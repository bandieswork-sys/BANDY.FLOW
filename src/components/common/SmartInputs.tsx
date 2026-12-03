import React, { useRef } from 'react';
import { useWorkspace } from '../../store/workspaceStore';
import { fixWordAtCursor, proofreadText } from '../../utils/spellingGrammar';

interface SmartInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  disableAutoGrammar?: boolean;
}

export const SmartInput: React.FC<SmartInputProps> = ({
  disableAutoGrammar = false,
  spellCheck,
  autoCorrect,
  autoCapitalize,
  onChange,
  onBlur,
  ...rest
}) => {
  const { workspace } = useWorkspace();
  const inputRef = useRef<HTMLInputElement>(null);
  const autoGrammarEnabled = !disableAutoGrammar && (workspace.autoGrammar ?? true) && !rest.readOnly;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (autoGrammarEnabled && (rest.type === undefined || rest.type === 'text' || rest.type === 'search')) {
      const target = e.currentTarget;
      const res = fixWordAtCursor(target.value, target.selectionStart);
      if (res.changed) {
        target.value = res.text;
        const nextPos = res.cursorPos;
        requestAnimationFrame(() => {
          if (inputRef.current && nextPos !== null && document.activeElement === inputRef.current) {
            inputRef.current.setSelectionRange(nextPos, nextPos);
          }
        });
      }
    }
    onChange?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    if (autoGrammarEnabled && (rest.type === undefined || rest.type === 'text' || rest.type === 'search')) {
      const target = e.currentTarget;
      const { fixed, fixCount } = proofreadText(target.value);
      if (fixCount > 0 && fixed !== target.value) {
        target.value = fixed;
        onChange?.(e as unknown as React.ChangeEvent<HTMLInputElement>);
      }
    }
    onBlur?.(e);
  };

  return (
    <input
      ref={inputRef}
      spellCheck={spellCheck ?? true}
      autoCorrect={autoCorrect ?? 'on'}
      autoCapitalize={autoCapitalize ?? 'sentences'}
      onChange={handleChange}
      onBlur={handleBlur}
      {...rest}
    />
  );
};

interface SmartTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  disableAutoGrammar?: boolean;
}

export const SmartTextarea: React.FC<SmartTextareaProps> = ({
  disableAutoGrammar = false,
  spellCheck,
  autoCorrect,
  autoCapitalize,
  onChange,
  onBlur,
  ...rest
}) => {
  const { workspace } = useWorkspace();
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const autoGrammarEnabled = !disableAutoGrammar && (workspace.autoGrammar ?? true) && !rest.readOnly;

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (autoGrammarEnabled) {
      const target = e.currentTarget;
      const res = fixWordAtCursor(target.value, target.selectionStart);
      if (res.changed) {
        target.value = res.text;
        const nextPos = res.cursorPos;
        requestAnimationFrame(() => {
          if (areaRef.current && nextPos !== null && document.activeElement === areaRef.current) {
            areaRef.current.setSelectionRange(nextPos, nextPos);
          }
        });
      }
    }
    onChange?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    if (autoGrammarEnabled) {
      const target = e.currentTarget;
      const { fixed, fixCount } = proofreadText(target.value);
      if (fixCount > 0 && fixed !== target.value) {
        target.value = fixed;
        onChange?.(e as unknown as React.ChangeEvent<HTMLTextAreaElement>);
      }
    }
    onBlur?.(e);
  };

  return (
    <textarea
      ref={areaRef}
      spellCheck={spellCheck ?? true}
      autoCorrect={autoCorrect ?? 'on'}
      autoCapitalize={autoCapitalize ?? 'sentences'}
      onChange={handleChange}
      onBlur={handleBlur}
      {...rest}
    />
  );
};
