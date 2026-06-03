package com.example.demo.config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({"/", "/signin", "/signup", "/dashboard", "/statistics"})
    public String index() {
        return "forward:/index.html";
    }
}
