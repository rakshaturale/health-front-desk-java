package com.healthfrontdesk.store;

import com.healthfrontdesk.model.Appointment;
import com.healthfrontdesk.model.AppointmentStatus;
import com.healthfrontdesk.model.Doctor;
import com.healthfrontdesk.model.Patient;
import com.healthfrontdesk.model.Priority;
import com.healthfrontdesk.model.QueueEntry;
import com.healthfrontdesk.model.QueueStatus;
import jakarta.annotation.PostConstruct;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class InMemoryStore {

    public static final List<String> DEPARTMENTS = List.of(
            "Cardiology",
            "Orthopedics",
            "Pediatrics",
            "General Medicine",
            "Dermatology",
            "Emergency"
    );

    public static final List<String> TIME_SLOTS = List.of(
            "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
            "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30"
    );

    private final Map<String, Patient> patients = new LinkedHashMap<>();
    private final Map<String, Appointment> appointments = new LinkedHashMap<>();
    private final Map<String, QueueEntry> queue = new LinkedHashMap<>();
    private final List<Doctor> doctors = new ArrayList<>();

    private final AtomicInteger patientSeq = new AtomicInteger(1000);
    private final AtomicInteger queueSeq = new AtomicInteger(2000);
    private final AtomicInteger appointmentSeq = new AtomicInteger(3000);
    private final AtomicInteger ticketSeq = new AtomicInteger(100);

    @PostConstruct
    public synchronized void reset() {
        patients.clear();
        appointments.clear();
        queue.clear();
        doctors.clear();
        patientSeq.set(1000);
        queueSeq.set(2000);
        appointmentSeq.set(3000);
        ticketSeq.set(100);
        seed();
    }

    public synchronized List<Patient> patients() {
        return List.copyOf(patients.values());
    }

    public synchronized Optional<Patient> findPatient(String id) {
        return Optional.ofNullable(patients.get(id));
    }

    public synchronized Patient savePatient(Patient patient) {
        patients.put(patient.id(), patient);
        return patient;
    }

    public synchronized String nextPatientId() {
        return "P-" + patientSeq.incrementAndGet();
    }

    public synchronized List<Appointment> appointments() {
        return List.copyOf(appointments.values());
    }

    public synchronized Optional<Appointment> findAppointment(String id) {
        return Optional.ofNullable(appointments.get(id));
    }

    public synchronized Appointment saveAppointment(Appointment appointment) {
        appointments.put(appointment.id(), appointment);
        return appointment;
    }

    public synchronized String nextAppointmentId() {
        return "A-" + appointmentSeq.incrementAndGet();
    }

    public synchronized List<QueueEntry> queue() {
        return List.copyOf(queue.values());
    }

    public synchronized Optional<QueueEntry> findQueueEntry(String id) {
        return Optional.ofNullable(queue.get(id));
    }

    public synchronized QueueEntry saveQueueEntry(QueueEntry entry) {
        queue.put(entry.id(), entry);
        return entry;
    }

    public synchronized String nextQueueId() {
        return "Q-" + queueSeq.incrementAndGet();
    }

    public synchronized String nextTicketNumber() {
        return "T-" + ticketSeq.incrementAndGet();
    }

    public synchronized List<Doctor> doctors() {
        return List.copyOf(doctors);
    }

    public synchronized Optional<Doctor> findDoctorByName(String name) {
        return doctors.stream().filter(doctor -> doctor.name().equals(name)).findFirst();
    }

    private void seed() {
        doctors.addAll(List.of(
                new Doctor("D-01", "Dr. Amelia Chen", "Cardiology"),
                new Doctor("D-02", "Dr. Marcus Hale", "Orthopedics"),
                new Doctor("D-03", "Dr. Priya Nair", "Pediatrics"),
                new Doctor("D-04", "Dr. James Okonkwo", "General Medicine"),
                new Doctor("D-05", "Dr. Sofia Alvarez", "Dermatology"),
                new Doctor("D-06", "Dr. Elena Rossi", "Emergency")
        ));

        Instant now = Instant.parse("2026-12-22T08:00:00Z");
        saveSeedPatient("P-1001", "Maya Thompson", "555-010-1001", 34, "Cardiology", "Follow-up visit", Priority.NORMAL, now);
        saveSeedPatient("P-1002", "Noah Patel", "555-010-1002", 8, "Pediatrics", "Fever and cough", Priority.URGENT, now);
        saveSeedPatient("P-1003", "Elena Vasquez", "555-010-1003", 67, "General Medicine", "Annual checkup", Priority.NORMAL, now);
        saveSeedPatient("P-1004", "Liam Brooks", "555-010-1004", 45, "Orthopedics", "Knee pain", Priority.NORMAL, now);
        saveSeedPatient("P-1005", "Aisha Rahman", "555-010-1005", 29, "Dermatology", "Skin rash", Priority.NORMAL, now);
        saveSeedPatient("P-1006", "Owen Kim", "555-010-1006", 52, "Cardiology", "Chest discomfort", Priority.EMERGENCY, now);
        saveSeedPatient("P-1007", "Chloe Martin", "555-010-1007", 41, "General Medicine", "Lab results review", Priority.NORMAL, now);
        saveSeedPatient("P-1008", "Diego Alvarez", "555-010-1008", 19, "Orthopedics", "Sports injury", Priority.URGENT, now);

        LocalDate today = LocalDate.now();
        saveSeedAppointment("A-3001", "P-1001", "Maya Thompson", "Dr. Amelia Chen", "Cardiology",
                today, LocalTime.of(10, 0), AppointmentStatus.SCHEDULED, "Bring prior ECG", now);
        saveSeedAppointment("A-3002", "P-1004", "Liam Brooks", "Dr. Marcus Hale", "Orthopedics",
                today, LocalTime.of(11, 0), AppointmentStatus.CHECKED_IN, "X-ray requested", now);
        saveSeedAppointment("A-3003", "P-1003", "Elena Vasquez", "Dr. James Okonkwo", "General Medicine",
                today, LocalTime.of(14, 0), AppointmentStatus.SCHEDULED, "", now);
        saveSeedAppointment("A-3004", "P-1007", "Chloe Martin", "Dr. James Okonkwo", "General Medicine",
                today.plusDays(1), LocalTime.of(9, 30), AppointmentStatus.SCHEDULED, "", now);
        saveSeedAppointment("A-3005", "P-1008", "Diego Alvarez", "Dr. Marcus Hale", "Orthopedics",
                today.minusDays(1), LocalTime.of(15, 0), AppointmentStatus.COMPLETED, "", now);
        saveSeedAppointment("A-3006", "P-1005", "Aisha Rahman", "Dr. Sofia Alvarez", "Dermatology",
                today, LocalTime.of(9, 0), AppointmentStatus.CHECKED_IN, "", now);
        saveSeedAppointment("A-3007", "P-1002", "Noah Patel", "Dr. Priya Nair", "Pediatrics",
                today, LocalTime.of(10, 30), AppointmentStatus.CHECKED_IN, "Parent accompanying", now);
        saveSeedAppointment("A-3008", "P-1006", "Owen Kim", "Dr. Amelia Chen", "Cardiology",
                today, LocalTime.of(9, 30), AppointmentStatus.CHECKED_IN, "Walk-in emergency", now);

        saveSeedQueue("Q-2001", "T-101", "P-1006", "Owen Kim", "Cardiology", Priority.EMERGENCY,
                QueueStatus.WAITING, now.plusSeconds(60), null, null);
        saveSeedQueue("Q-2002", "T-102", "P-1002", "Noah Patel", "Pediatrics", Priority.URGENT,
                QueueStatus.WAITING, now.plusSeconds(180), null, null);
        saveSeedQueue("Q-2003", "T-103", "P-1004", "Liam Brooks", "Orthopedics", Priority.NORMAL,
                QueueStatus.WAITING, now.plusSeconds(420), null, null);
        saveSeedQueue("Q-2004", "T-104", "P-1005", "Aisha Rahman", "Dermatology", Priority.NORMAL,
                QueueStatus.CALLED, now.plusSeconds(30), now.plusSeconds(480), null);
    }

    private void saveSeedPatient(String id, String name, String phone, int age, String department,
                                 String reason, Priority priority, Instant now) {
        patients.put(id, new Patient(id, name, phone, age, department, reason, priority, now, now));
        int numeric = Integer.parseInt(id.substring(2));
        patientSeq.updateAndGet(current -> Math.max(current, numeric));
    }

    private void saveSeedAppointment(String id, String patientId, String patientName, String doctor,
                                     String department, LocalDate date, LocalTime time, AppointmentStatus status,
                                     String notes, Instant now) {
        appointments.put(id, new Appointment(id, patientId, patientName, doctor, department, date, time, status, notes, now, now));
        int numeric = Integer.parseInt(id.substring(2));
        appointmentSeq.updateAndGet(current -> Math.max(current, numeric));
    }

    private void saveSeedQueue(String id, String ticket, String patientId, String patientName, String department,
                               Priority priority, QueueStatus status, Instant checkedIn, Instant calledAt, Instant completedAt) {
        queue.put(id, new QueueEntry(id, ticket, patientId, patientName, department, priority, status, checkedIn, calledAt, completedAt));
        int numeric = Integer.parseInt(id.substring(2));
        queueSeq.updateAndGet(current -> Math.max(current, numeric));
        int ticketNumeric = Integer.parseInt(ticket.substring(2));
        ticketSeq.updateAndGet(current -> Math.max(current, ticketNumeric));
    }
}
