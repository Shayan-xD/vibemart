package com.example.demo.mapper;

import com.example.demo.dto.*;
import com.example.demo.model.*;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface OrderMapper {
    OrderResponseDTO toDTO(Order entity);

    OrderItemDTO toDTO(OrderItem entity);

    ShippingAddress toEntity(ShippingAddressDTO dto);
    ShippingAddressDTO toDTO(ShippingAddress entity);

    PaymentInfoDTO toDTO(PaymentInfo entity);
}
