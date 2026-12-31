package com.example.demo.config;

import com.example.demo.service.AdminService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

// Gives a request the admin role when it carries a valid admin token. SecurityConfig decides where the role is needed.
class AdminTokenFilter extends OncePerRequestFilter {

    private final AdminService adminService;

    AdminTokenFilter(AdminService adminService) {
        this.adminService = adminService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (adminService.isAdmin(request.getHeader("Authorization"))) {
            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                    "admin", null, AuthorityUtils.createAuthorityList("ROLE_ADMIN")));
        }
        chain.doFilter(request, response);
    }
}
