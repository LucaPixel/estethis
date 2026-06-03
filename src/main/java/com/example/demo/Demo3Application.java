package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

@SpringBootApplication
public class Demo3Application {

    public static void main(String[] args) {
        configureDatabaseUrl();
        SpringApplication.run(Demo3Application.class, args);
    }

    private static void configureDatabaseUrl() {
        String databaseUrl = System.getenv("DATABASE_URL");
        if (databaseUrl == null || databaseUrl.isBlank()) {
            return;
        }

        URI uri = URI.create(databaseUrl.replaceFirst("^postgres://", "postgresql://"));
        String[] userInfo = uri.getUserInfo() == null ? new String[0] : uri.getUserInfo().split(":", 2);
        String username = userInfo.length > 0 ? URLDecoder.decode(userInfo[0], StandardCharsets.UTF_8) : "";
        String password = userInfo.length > 1 ? URLDecoder.decode(userInfo[1], StandardCharsets.UTF_8) : "";
        String query = uri.getRawQuery();
        String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();
        String jdbcUrl = "jdbc:postgresql://" + uri.getHost() + port + uri.getPath()
                + (query == null || query.isBlank() ? "" : "?" + query);

        System.setProperty("spring.datasource.url", jdbcUrl);
        System.setProperty("spring.datasource.username", username);
        System.setProperty("spring.datasource.password", password);
        System.setProperty("spring.datasource.driver-class-name", "org.postgresql.Driver");
        System.setProperty("spring.h2.console.enabled", "false");
    }

}
