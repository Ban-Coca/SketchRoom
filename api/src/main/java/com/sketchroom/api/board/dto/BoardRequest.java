package com.sketchroom.api.board.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record BoardRequest(@NotBlank @Size(max = 100) String title) { }
