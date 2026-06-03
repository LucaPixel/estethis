package com.example.demo.event;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EventRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 100, message = "Title must be at most 100 characters.")
        String title,

        @NotBlank(message = "Date is required.")
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}", message = "Date must use YYYY-MM-DD format.")
        String date,

        @NotBlank(message = "Time is required.")
        @Pattern(regexp = "([01]\\d|2[0-3]):[0-5]\\d", message = "Time must use HH:mm 24-hour format.")
        String time,

        @Size(max = 500, message = "Description must be at most 500 characters.")
        String description,

        @NotBlank(message = "Color is required.")
        @Pattern(regexp = "#[0-9a-fA-F]{6}", message = "Color must be a hex value such as #4F7DF3.")
        String color,

        Boolean attended
) {
}
