package com.example.finance.controller;

import com.example.finance.dto.EndpointHealthDto;
import com.example.finance.dto.SystemHealth;
import com.example.finance.service.HealthService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class SystemController {

    private final HealthService healthService;

    public SystemController(HealthService healthService) {
        this.healthService = healthService;
    }

    @GetMapping("/api/system/health")
    public SystemHealth systemHealth() {
        return healthService.systemHealth();
    }

    @GetMapping("/api/market/endpoints/status")
    public List<EndpointHealthDto> endpointStatuses() {
        return healthService.endpointStatuses();
    }
}
