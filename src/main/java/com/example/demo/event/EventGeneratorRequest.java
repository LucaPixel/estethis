package com.example.demo.event;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record EventGeneratorRequest(
        @Min(value = 1, message = "Batch size must be at least 1.")
        @Max(value = 10, message = "Batch size must be at most 10.")
        Integer batchSize,

        @Min(value = 1000, message = "Interval must be at least 1000 milliseconds.")
        @Max(value = 60000, message = "Interval must be at most 60000 milliseconds.")
        Long intervalMs
) {
}
