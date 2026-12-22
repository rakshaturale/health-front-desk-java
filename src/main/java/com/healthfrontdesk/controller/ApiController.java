package com.healthfrontdesk.controller;

import com.healthfrontdesk.dto.AppointmentRequest;
import com.healthfrontdesk.dto.CheckInRequest;
import com.healthfrontdesk.dto.DashboardStats;
import com.healthfrontdesk.dto.PatientRequest;
import com.healthfrontdesk.dto.RegisterCheckInRequest;
import com.healthfrontdesk.dto.StatusUpdateRequest;
import com.healthfrontdesk.model.Appointment;
import com.healthfrontdesk.model.Doctor;
import com.healthfrontdesk.model.Patient;
import com.healthfrontdesk.model.QueueEntry;
import com.healthfrontdesk.service.FrontDeskService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ApiController {

    private final FrontDeskService service;

    public ApiController(FrontDeskService service) {
        this.service = service;
    }

    @GetMapping("/health")
    public Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @PostMapping("/reset")
    public Map<String, String> reset() {
        service.reset();
        return Map.of("status", "reset", "message", "Sample clinic data has been restored.");
    }

    @GetMapping("/stats")
    public DashboardStats stats() {
        return service.stats();
    }

    @GetMapping("/departments")
    public List<String> departments() {
        return service.departments();
    }

    @GetMapping("/time-slots")
    public List<String> timeSlots() {
        return service.timeSlots();
    }

    @GetMapping("/doctors")
    public List<Doctor> doctors() {
        return service.doctors();
    }

    @GetMapping("/patients")
    public List<Patient> patients(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String department
    ) {
        return service.searchPatients(q, department);
    }

    @GetMapping("/patients/{id}")
    public Patient patient(@PathVariable String id) {
        return service.getPatient(id);
    }

    @PostMapping("/patients")
    @ResponseStatus(HttpStatus.CREATED)
    public Patient createPatient(@Valid @RequestBody PatientRequest request) {
        return service.createPatient(request);
    }

    @PostMapping("/check-in")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> registerCheckIn(@Valid @RequestBody RegisterCheckInRequest request) {
        return service.registerAndMaybeCheckIn(request);
    }

    @PutMapping("/patients/{id}")
    public Patient updatePatient(@PathVariable String id, @Valid @RequestBody PatientRequest request) {
        return service.updatePatient(id, request);
    }

    @GetMapping("/appointments")
    public List<Appointment> appointments(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return service.listAppointments(status, date);
    }

    @GetMapping("/appointments/{id}")
    public Appointment appointment(@PathVariable String id) {
        return service.getAppointment(id);
    }

    @PostMapping("/appointments")
    @ResponseStatus(HttpStatus.CREATED)
    public Appointment bookAppointment(@Valid @RequestBody AppointmentRequest request) {
        return service.bookAppointment(request);
    }

    @PatchMapping("/appointments/{id}/status")
    public Appointment updateAppointmentStatus(
            @PathVariable String id,
            @Valid @RequestBody StatusUpdateRequest request
    ) {
        return service.updateAppointmentStatus(id, request.status());
    }

    @GetMapping("/queue")
    public List<QueueEntry> queue(@RequestParam(required = false) String status) {
        return service.listQueue(status);
    }

    @PostMapping("/queue/check-in")
    @ResponseStatus(HttpStatus.CREATED)
    public QueueEntry checkInExisting(@Valid @RequestBody CheckInRequest request) {
        return service.checkInPatient(request.patientId());
    }

    @PostMapping("/queue/call-next")
    public QueueEntry callNext() {
        return service.callNext();
    }

    @PatchMapping("/queue/{id}/complete")
    public QueueEntry completeQueue(@PathVariable String id) {
        return service.completeQueueEntry(id);
    }
}
