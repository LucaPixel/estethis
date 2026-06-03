package com.example.demo.stats;

import com.example.demo.auth.AuthService;
import com.example.demo.user.SessionUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.example.demo.auth.AuthSupport.extractBearerToken;

@RestController
@RequestMapping("/api/statistics")
public class StatisticsController {

    private final StatisticsService statisticsService;
    private final AuthService authService;

    public StatisticsController(StatisticsService statisticsService, AuthService authService) {
        this.statisticsService = statisticsService;
        this.authService = authService;
    }

    @GetMapping
    public StatisticsResponse getStatistics(@RequestHeader("Authorization") String authorizationHeader) {
        SessionUser user = authService.requirePermission(extractBearerToken(authorizationHeader), "STATISTICS_READ");
        return statisticsService.buildForUser(user.id());
    }
}
