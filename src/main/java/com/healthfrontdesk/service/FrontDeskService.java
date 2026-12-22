package com.healthfrontdesk.service;

import com.healthfrontdesk.dto.AppointmentRequest;
import com.healthfrontdesk.dto.DashboardStats;
import com.healthfrontdesk.dto.PatientRequest;
import com.healthfrontdesk.dto.RegisterCheckInRequest;
import com.healthfrontdesk.exception.BadRequestException;
import com.healthfrontdesk.exception.NotFoundException;
import com.healthfrontdesk.model.Appointment;
import com.healthfrontdesk.model.AppointmentStatus;
import com.healthfrontdesk.model.Doctor;
import com.healthfrontdesk.model.Patient;
import com.healthfrontdesk.model.Priority;
import com.healthfrontdesk.model.QueueEntry;
import com.healthfrontdesk.model.QueueStatus;
import com.healthfrontdesk.store.InMemoryStore;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class FrontDeskService {

    private static final Map<AppointmentStatus, Set<AppointmentStatus>> ALLOWED_TRANSITIONS = Map.of(
            AppointmentStatus.SCHEDULED, Set.of(AppointmentStatus.CHECKED_IN, AppointmentStatus.CANCELLED),
            AppointmentStatus.CHECKED_IN, Set.of(AppointmentStatus.COMPLETED, AppointmentStatus.CANCELLED),
            AppointmentStatus.COMPLETED, Set.of(),
            AppointmentStatus.CANCELLED, Set.of()
    );

    private final InMemoryStore store;

    public FrontDeskService(InMemoryStore store) {
        this.store = store;
    }

    public void reset() {
        store.reset();
    }

    public DashboardStats stats() {
        int scheduled = (int) store.appointments().stream()
                .filter(appointment -> appointment.status() == AppointmentStatus.SCHEDULED)
                .count();
        int waiting = (int) store.queue().stream()
                .filter(entry -> entry.status() == QueueStatus.WAITING)
                .count();
        int called = (int) store.queue().stream()
                .filter(entry -> entry.status() == QueueStatus.CALLED)
                .count();
        return new DashboardStats(store.patients().size(), scheduled, waiting, called);
    }

    public List<String> departments() {
        return InMemoryStore.DEPARTMENTS;
    }

    public List<String> timeSlots() {
        return InMemoryStore.TIME_SLOTS;
    }

    public List<Doctor> doctors() {
        return store.doctors();
    }

    public List<Patient> searchPatients(String query, String department) {
        String needle = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        String dept = department == null ? "" : department.trim();
        return store.patients().stream()
                .filter(patient -> dept.isEmpty() || patient.department().equalsIgnoreCase(dept))
                .filter(patient -> needle.isEmpty()
                        || patient.fullName().toLowerCase(Locale.ROOT).contains(needle)
                        || patient.id().toLowerCase(Locale.ROOT).contains(needle)
                        || patient.phoneNumber().toLowerCase(Locale.ROOT).contains(needle))
                .sorted(Comparator.comparing(Patient::fullName))
                .toList();
    }

    public Patient getPatient(String id) {
        return store.findPatient(id).orElseThrow(() -> new NotFoundException("Patient " + id + " was not found."));
    }

    public Patient createPatient(PatientRequest request) {
        validateDepartment(request.department());
        Instant now = Instant.now();
        Patient patient = new Patient(
                store.nextPatientId(),
                request.fullName().trim(),
                request.phoneNumber().trim(),
                request.age(),
                request.department().trim(),
                request.visitReason().trim(),
                request.priority(),
                now,
                now
        );
        return store.savePatient(patient);
    }

    public Map<String, Object> registerAndMaybeCheckIn(RegisterCheckInRequest request) {
        Patient patient = createPatient(new PatientRequest(
                request.fullName(),
                request.phoneNumber(),
                request.age(),
                request.department(),
                request.visitReason(),
                request.priority()
        ));
        QueueEntry queueEntry = null;
        if (request.checkInNow()) {
            queueEntry = checkInPatient(patient.id());
        }
        return Map.of(
                "patient", patient,
                "queueEntry", queueEntry == null ? Map.of() : queueEntry,
                "checkedIn", queueEntry != null
        );
    }

    public Patient updatePatient(String id, PatientRequest request) {
        Patient existing = getPatient(id);
        validateDepartment(request.department());
        Patient updated = new Patient(
                existing.id(),
                request.fullName().trim(),
                request.phoneNumber().trim(),
                request.age(),
                request.department().trim(),
                request.visitReason().trim(),
                request.priority(),
                existing.createdAt(),
                Instant.now()
        );
        store.savePatient(updated);
        refreshDenormalizedNames(updated);
        return updated;
    }

    public List<Appointment> listAppointments(String status, LocalDate date) {
        return store.appointments().stream()
                .filter(appointment -> status == null || status.isBlank()
                        || appointment.status().name().equalsIgnoreCase(status))
                .filter(appointment -> date == null || appointment.date().equals(date))
                .sorted(Comparator.comparing(Appointment::date).thenComparing(Appointment::timeSlot))
                .toList();
    }

    public Appointment getAppointment(String id) {
        return store.findAppointment(id)
                .orElseThrow(() -> new NotFoundException("Appointment " + id + " was not found."));
    }

    public Appointment bookAppointment(AppointmentRequest request) {
        Patient patient = getPatient(request.patientId());
        validateDepartment(request.department());
        Doctor doctor = store.findDoctorByName(request.doctorName())
                .orElseThrow(() -> new BadRequestException("Select a doctor from the clinic roster."));
        if (!doctor.department().equals(request.department())) {
            throw new BadRequestException("The selected doctor does not practice in " + request.department() + ".");
        }
        if (request.date().isBefore(LocalDate.now())) {
            throw new BadRequestException("Appointments cannot be booked in the past.");
        }
        if (!InMemoryStore.TIME_SLOTS.contains(formatSlot(request.timeSlot()))) {
            throw new BadRequestException("Select a valid clinic time slot.");
        }
        boolean slotTaken = store.appointments().stream()
                .anyMatch(existing -> existing.doctorName().equals(doctor.name())
                        && existing.date().equals(request.date())
                        && existing.timeSlot().equals(request.timeSlot())
                        && existing.status() != AppointmentStatus.CANCELLED);
        if (slotTaken) {
            throw new BadRequestException("That doctor already has an appointment in the selected time slot.");
        }

        Instant now = Instant.now();
        Appointment appointment = new Appointment(
                store.nextAppointmentId(),
                patient.id(),
                patient.fullName(),
                doctor.name(),
                request.department(),
                request.date(),
                request.timeSlot(),
                AppointmentStatus.SCHEDULED,
                request.notes() == null ? "" : request.notes().trim(),
                now,
                now
        );
        return store.saveAppointment(appointment);
    }

    public Appointment updateAppointmentStatus(String id, AppointmentStatus nextStatus) {
        Appointment existing = getAppointment(id);
        Set<AppointmentStatus> allowed = ALLOWED_TRANSITIONS.get(existing.status());
        if (!allowed.contains(nextStatus)) {
            throw new BadRequestException("Cannot change appointment status from "
                    + existing.status() + " to " + nextStatus + ".");
        }
        Appointment updated = new Appointment(
                existing.id(),
                existing.patientId(),
                existing.patientName(),
                existing.doctorName(),
                existing.department(),
                existing.date(),
                existing.timeSlot(),
                nextStatus,
                existing.notes(),
                existing.createdAt(),
                Instant.now()
        );
        store.saveAppointment(updated);
        if (nextStatus == AppointmentStatus.CHECKED_IN) {
            checkInPatient(existing.patientId());
        }
        if (nextStatus == AppointmentStatus.COMPLETED) {
            completeActiveQueueForPatient(existing.patientId());
        }
        return updated;
    }

    public List<QueueEntry> listQueue(String status) {
        return store.queue().stream()
                .filter(entry -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || entry.status().name().equalsIgnoreCase(status))
                .sorted(queueComparator())
                .toList();
    }

    public QueueEntry checkInPatient(String patientId) {
        Patient patient = getPatient(patientId);
        boolean alreadyActive = store.queue().stream()
                .anyMatch(entry -> entry.patientId().equals(patientId)
                        && entry.status() != QueueStatus.COMPLETED);
        if (alreadyActive) {
            throw new BadRequestException(patient.fullName() + " is already in the waiting room.");
        }
        Instant now = Instant.now();
        QueueEntry entry = new QueueEntry(
                store.nextQueueId(),
                store.nextTicketNumber(),
                patient.id(),
                patient.fullName(),
                patient.department(),
                patient.priority(),
                QueueStatus.WAITING,
                now,
                null,
                null
        );
        return store.saveQueueEntry(entry);
    }

    public QueueEntry callNext() {
        boolean someoneCalled = store.queue().stream().anyMatch(entry -> entry.status() == QueueStatus.CALLED);
        if (someoneCalled) {
            throw new BadRequestException("Complete the currently called patient before calling the next one.");
        }
        QueueEntry next = store.queue().stream()
                .filter(entry -> entry.status() == QueueStatus.WAITING)
                .min(waitingComparator())
                .orElseThrow(() -> new BadRequestException("There are no patients waiting in the queue."));
        QueueEntry called = new QueueEntry(
                next.id(),
                next.ticketNumber(),
                next.patientId(),
                next.patientName(),
                next.department(),
                next.priority(),
                QueueStatus.CALLED,
                next.checkedInAt(),
                Instant.now(),
                null
        );
        return store.saveQueueEntry(called);
    }

    public QueueEntry completeQueueEntry(String id) {
        QueueEntry existing = store.findQueueEntry(id)
                .orElseThrow(() -> new NotFoundException("Queue entry " + id + " was not found."));
        if (existing.status() == QueueStatus.COMPLETED) {
            throw new BadRequestException("This patient has already been marked completed.");
        }
        QueueEntry completed = new QueueEntry(
                existing.id(),
                existing.ticketNumber(),
                existing.patientId(),
                existing.patientName(),
                existing.department(),
                existing.priority(),
                QueueStatus.COMPLETED,
                existing.checkedInAt(),
                existing.calledAt(),
                Instant.now()
        );
        return store.saveQueueEntry(completed);
    }

    private void completeActiveQueueForPatient(String patientId) {
        store.queue().stream()
                .filter(entry -> entry.patientId().equals(patientId) && entry.status() != QueueStatus.COMPLETED)
                .findFirst()
                .ifPresent(entry -> completeQueueEntry(entry.id()));
    }

    private void refreshDenormalizedNames(Patient patient) {
        store.appointments().stream()
                .filter(appointment -> appointment.patientId().equals(patient.id()))
                .forEach(appointment -> store.saveAppointment(new Appointment(
                        appointment.id(),
                        appointment.patientId(),
                        patient.fullName(),
                        appointment.doctorName(),
                        appointment.department(),
                        appointment.date(),
                        appointment.timeSlot(),
                        appointment.status(),
                        appointment.notes(),
                        appointment.createdAt(),
                        Instant.now()
                )));
        store.queue().stream()
                .filter(entry -> entry.patientId().equals(patient.id()))
                .forEach(entry -> store.saveQueueEntry(new QueueEntry(
                        entry.id(),
                        entry.ticketNumber(),
                        entry.patientId(),
                        patient.fullName(),
                        patient.department(),
                        patient.priority(),
                        entry.status(),
                        entry.checkedInAt(),
                        entry.calledAt(),
                        entry.completedAt()
                )));
    }

    private void validateDepartment(String department) {
        if (!InMemoryStore.DEPARTMENTS.contains(department)) {
            throw new BadRequestException("Select a valid department.");
        }
    }

    private Comparator<QueueEntry> waitingComparator() {
        return Comparator
                .comparingInt((QueueEntry entry) -> priorityRank(entry.priority()))
                .thenComparing(QueueEntry::checkedInAt);
    }

    private Comparator<QueueEntry> queueComparator() {
        return Comparator
                .comparingInt((QueueEntry entry) -> statusRank(entry.status()))
                .thenComparingInt(entry -> priorityRank(entry.priority()))
                .thenComparing(QueueEntry::checkedInAt);
    }

    private int priorityRank(Priority priority) {
        return switch (priority) {
            case EMERGENCY -> 0;
            case URGENT -> 1;
            case NORMAL -> 2;
        };
    }

    private int statusRank(QueueStatus status) {
        return switch (status) {
            case CALLED -> 0;
            case WAITING -> 1;
            case COMPLETED -> 2;
        };
    }

    private String formatSlot(LocalTime time) {
        return String.format("%02d:%02d", time.getHour(), time.getMinute());
    }
}
