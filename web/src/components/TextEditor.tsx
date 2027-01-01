import { useEffect, useRef } from "react";
import { Html } from "react-konva-utils";
import type Konva from "konva";
import type { TextAlignment } from "../state/type";

interface TextEditorProps {
  textNode: Konva.Text;
  fontSize: number;
  fontColor: string;
  fontStyle: string;
  textAlign: TextAlignment;
  opacity: number;
  onClose: () => void;
  onChange: (text: string) => void;
}

function TextArea({ textNode, fontSize, fontColor, fontStyle, textAlign, opacity, onClose, onChange }: TextEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const position = textNode.getAbsolutePosition();
    const scale = textNode.getAbsoluteScale();

    textarea.value = textNode.text();
    textarea.style.left = `${position.x}px`;
    textarea.style.top = `${position.y}px`;
    textarea.style.width = `${textNode.width() * scale.x}px`;
    textarea.style.transform = `rotate(${textNode.getAbsoluteRotation()}deg)`;

    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, [textNode]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const scale = textNode.getAbsoluteScale();
    textarea.style.width = `${textNode.width() * scale.x}px`;
    textarea.style.fontSize = `${fontSize * scale.y}px`;
    textarea.style.lineHeight = `${textNode.lineHeight()}`;
    textarea.style.fontFamily = textNode.fontFamily();
    textarea.style.textAlign = textAlign;
    textarea.style.fontStyle = fontStyle.includes("italic") ? "italic" : "normal";
    textarea.style.fontWeight = fontStyle.includes("bold") ? "bold" : "normal";
    textarea.style.color = fontColor;
    textarea.style.opacity = String(opacity);
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight + 3}px`;
  }, [fontColor, fontSize, fontStyle, opacity, textAlign, textNode]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const close = (commit: boolean) => {
      if (commit) onChange(textarea.value);
      onClose();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        close(true);
      } else if (event.key === "Escape") {
        event.preventDefault();
        close(false);
      }
    };

    const handleInput = () => {
      const scale = textNode.getAbsoluteScale();
      textarea.style.width = `${textNode.width() * scale.x}px`;
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight + 3}px`;
    };

    const handleOutsideClick = (event: MouseEvent) => {
      if (event.target !== textarea) close(true);
    };

    textarea.addEventListener("keydown", handleKeyDown);
    textarea.addEventListener("input", handleInput);
    const outsideClickTimeout = window.setTimeout(() => {
      window.addEventListener("click", handleOutsideClick);
    });

    return () => {
      window.clearTimeout(outsideClickTimeout);
      textarea.removeEventListener("keydown", handleKeyDown);
      textarea.removeEventListener("input", handleInput);
      window.removeEventListener("click", handleOutsideClick);
    };
  }, [onChange, onClose, textNode]);

  return (
    <textarea
      ref={textareaRef}
      style={{
        position: "absolute",
        minHeight: "1em",
        padding: 0,
        margin: 0,
        border: "none",
        outline: "none",
        resize: "none",
        overflow: "hidden",
        background: "transparent",
        transformOrigin: "left top",
      }}
    />
  );
}

function TextEditor(props: TextEditorProps) {
  return (
    <Html transform={false}>
      <TextArea {...props} />
    </Html>
  );
}

export default TextEditor;
