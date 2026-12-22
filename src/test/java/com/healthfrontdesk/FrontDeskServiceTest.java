package com.healthfrontdesk;

import com.healthfrontdesk.dto.PatientRequest;
import com.healthfrontdesk.model.Patient;
import com.healthfrontdesk.model.Priority;
import com.healthfrontdesk.service.FrontDeskService;
import com.healthfrontdesk.store.InMemoryStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

class FrontDeskServiceTest {

    private FrontDeskService service;

    @BeforeEach
    void setUp() {
        InMemoryStore store = new InMemoryStore();
        store.reset();
        service = new FrontDeskService(store);
    }

    @Test
    void searchFindsSeededPatientByName() {
        assertFalse(service.searchPatients("Maya", null).isEmpty());
        assertEquals("Maya Thompson", service.searchPatients("Maya", null).get(0).fullName());
    }

    @Test
    void createPatientAssignsNextId() {
        Patient created = service.createPatient(new PatientRequest(
                "Jordan Hale",
                "555-010-1999",
                30,
                "General Medicine",
                "Sore throat",
                Priority.NORMAL
        ));
        assertEquals("P-1009", created.id());
    }
}
