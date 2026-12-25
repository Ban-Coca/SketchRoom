package com.sketchroom.api.board;

public enum Role {
    VIEWER, EDITOR, OWNER;

    public boolean atLeast(Role minimum){
        return ordinal() >= minimum.ordinal();
    }
}
