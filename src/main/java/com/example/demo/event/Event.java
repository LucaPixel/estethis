package com.example.demo.event;

import com.example.demo.user.User;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "events")
public class Event {

    @Id
    private String id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "event_time", nullable = false)
    private LocalTime eventTime;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 7)
    private String color;

    private Boolean attended;

    protected Event() {
    }

    public Event(String id, User user, String title, String date, String time, String description, String color, Boolean attended) {
        this.id = id;
        this.user = user;
        this.title = title;
        this.eventDate = LocalDate.parse(date);
        this.eventTime = LocalTime.parse(time);
        this.description = description;
        this.color = color;
        this.attended = attended;
    }

    public String id() {
        return id;
    }

    public String getId() {
        return id();
    }

    public String userId() {
        return user.id();
    }

    public String getUserId() {
        return userId();
    }

    public String title() {
        return title;
    }

    public String getTitle() {
        return title();
    }

    public String date() {
        return eventDate.toString();
    }

    public String getDate() {
        return date();
    }

    public String time() {
        return eventTime.toString();
    }

    public String getTime() {
        return time();
    }

    public String description() {
        return description;
    }

    public String getDescription() {
        return description();
    }

    public String color() {
        return color;
    }

    public String getColor() {
        return color();
    }

    public Boolean attended() {
        return attended;
    }

    public Boolean getAttended() {
        return attended();
    }

    public void update(String title, String date, String time, String description, String color, Boolean attended) {
        this.title = title;
        this.eventDate = LocalDate.parse(date);
        this.eventTime = LocalTime.parse(time);
        this.description = description;
        this.color = color;
        this.attended = attended;
    }
}
