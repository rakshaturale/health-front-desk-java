package com.healthfrontdesk.dto;

public record DashboardStats(
        int patientCount,
        int scheduledAppointments,
        int waitingPatients,
        int calledPatients
) {
}
