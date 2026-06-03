package com.example.demo.user;

import java.util.Set;

public record SessionUser(String id, String username, String email, Set<String> roles, Set<String> permissions) {
}
