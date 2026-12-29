package com.example.demo.service;

import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

// Counts requests per key in memory. Enough for one server; the counts restart with the app.
@Component
public class RateLimiter {

    private static final long KEEP_MS = Duration.ofHours(1).toMillis();

    private final Map<String, Deque<Long>> requests = new HashMap<>();

    /** Records the request and returns true if it is within both limits. The longest window is one hour. */
    public synchronized boolean allow(String key, int perMinute, int perHour) {
        long now = System.currentTimeMillis();
        if (requests.size() > 5000) {
            requests.values().removeIf(times -> times.isEmpty() || times.peekLast() < now - KEEP_MS);
        }
        Deque<Long> times = requests.computeIfAbsent(key, k -> new ArrayDeque<>());
        while (!times.isEmpty() && times.peekFirst() < now - KEEP_MS) {
            times.pollFirst();
        }
        long lastMinute = times.stream().filter(time -> time > now - 60_000).count();
        if (times.size() >= perHour || lastMinute >= perMinute) {
            return false;
        }
        times.addLast(now);
        return true;
    }
}
