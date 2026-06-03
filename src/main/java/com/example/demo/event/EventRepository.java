package com.example.demo.event;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;
import java.util.Optional;

public interface EventRepository extends JpaRepository<Event, String>, JpaSpecificationExecutor<Event> {
    List<Event> findByUser_IdOrderByEventDateAscEventTimeAsc(String userId);

    Page<Event> findByUser_Id(String userId, Pageable pageable);

    Optional<Event> findByIdAndUser_Id(String id, String userId);

    long countByUser_Id(String userId);
}
