package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class VibeMartApplication {

	public static void main(String[] args) {
		SpringApplication.run(VibeMartApplication.class, args);
	}

}
