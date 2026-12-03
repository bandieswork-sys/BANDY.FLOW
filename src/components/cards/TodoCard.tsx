import React, { useState } from 'react';
import { createId, useWorkspace } from '../../store/workspaceStore';
import { CardItem } from '../../types/workspace';
import { isValidHex } from '../../utils/color';
import { proofreadText } from '../../utils/spellingGrammar';
import { SmartInput } from '../common/SmartInputs';
import {
  SFArrowDown,
  SFArrowUp,
  SFCheck,
  SFEye,
  SFEyeSlash,
  SFPlus,
  SFTrash,
} from '../icons/AppleIcons';

interface TodoCardProps {
  card: CardItem;
}

export const TodoCard: React.FC<TodoCardProps> = ({ card }) => {
  const { updateCard, isReadOnly, workspace } = useWorkspace();
  const [newTaskText, setNewTaskText] = useState('');

  const tasks = card.tasks ?? [];
  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;
  const visibleTasks = card.hideCompleted ? tasks.filter((t) => !t.done) : tasks;
  const accentHex = card.accentColor && isValidHex(card.accentColor) ? card.accentColor : undefined;

  const toggleTask = (taskId: string) => {
    if (isReadOnly) return;
    updateCard(
      card.id,
      {
        tasks: tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
      },
      true
    );
  };

  const updateTaskText = (taskId: string, text: string, record = false) => {
    if (isReadOnly) return;
    updateCard(
      card.id,
      {
        tasks: tasks.map((t) => (t.id === taskId ? { ...t, text } : t)),
      },
      record
    );
  };

  const removeTask = (taskId: string) => {
    if (isReadOnly) return;
    updateCard(card.id, { tasks: tasks.filter((t) => t.id !== taskId) }, true);
  };

  const moveTask = (taskId: string, dir: -1 | 1) => {
    if (isReadOnly) return;
    const idx = tasks.findIndex((t) => t.id === taskId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= tasks.length) return;
    const next = [...tasks];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    updateCard(card.id, { tasks: next }, true);
  };

  const addTask = () => {
    if (isReadOnly) return;
    const raw = newTaskText.trim();
    if (!raw) return;
    const finalText = (workspace.autoGrammar ?? true) ? proofreadText(raw).fixed : raw;
    updateCard(
      card.id,
      { tasks: [...tasks, { id: createId('task'), text: finalText, done: false }] },
      true
    );
    setNewTaskText('');
  };

  const isInColumn = Boolean(card.parentColumnId);

  return (
    <div className={`w-full h-full flex flex-col overflow-hidden font-sf-pro ${isInColumn ? 'p-4' : 'p-5'}`}>
      <div className="flex items-center justify-between gap-2 mb-2.5 shrink-0">
        <SmartInput
          type="text"
          dir="auto"
          value={card.title ?? ''}
          readOnly={isReadOnly}
          placeholder="Checklist title…"
          onPointerDown={(e) => {
            if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
          }}
          onChange={(e) => updateCard(card.id, { title: e.target.value }, false)}
          onBlur={(e) => updateCard(card.id, { title: e.target.value }, true)}
          className="flex-1 min-w-0 bg-transparent font-sf-pro text-[14.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none truncate"
        />
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-sf-mono text-[11px] tabular-nums text-[#6E6E73] dark:text-[#98989D]">
            {doneCount}/{tasks.length}
          </span>
          {!isReadOnly && (
            <button
              type="button"
              title={card.hideCompleted ? 'Show completed tasks' : 'Hide completed tasks'}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => updateCard(card.id, { hideCompleted: !card.hideCompleted }, true)}
              className="p-1 rounded-lg hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-[#6E6E73] dark:text-[#98989D] transition-colors"
            >
              {card.hideCompleted ? <SFEyeSlash className="w-3.5 h-3.5" /> : <SFEye className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1 rounded-full bg-[#E5E5EA] dark:bg-[#2C2C2E] overflow-hidden mb-3.5 shrink-0">
        <div
          className="h-full bg-[#007AFF] dark:bg-[#0A84FF] rounded-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            ...(accentHex ? { backgroundColor: accentHex } : {}),
          }}
        />
      </div>

      {/* Tasks List */}
      <div className="atelier-scroll flex-1 overflow-y-auto space-y-2.5">
        {visibleTasks.map((task) => (
          <div
            key={task.id}
            className="group/task flex items-center gap-2.5 text-[13px]"
          >
            <button
              type="button"
              disabled={isReadOnly}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => toggleTask(task.id)}
              style={
                task.done && accentHex
                  ? { backgroundColor: accentHex, borderColor: accentHex }
                  : undefined
              }
              className={`w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-all ${
                task.done
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] border-[#007AFF] dark:border-[#0A84FF] text-white'
                  : 'border-[#C7C7CC] dark:border-[#48484A] hover:border-[#007AFF] dark:hover:border-[#0A84FF]'
              }`}
            >
              {task.done && <SFCheck className="w-3 h-3" />}
            </button>
            <SmartInput
              type="text"
              dir="auto"
              value={task.text}
              readOnly={isReadOnly}
              onPointerDown={(e) => {
                if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
              }}
              onChange={(e) => updateTaskText(task.id, e.target.value, false)}
              onBlur={(e) => updateTaskText(task.id, e.target.value, true)}
              className={`flex-1 min-w-0 bg-transparent focus:outline-none font-sf-pro text-[13px] leading-snug ${
                task.done
                  ? 'line-through text-[#8E8E93] dark:text-[#636366]'
                  : 'text-[#1D1D1F] dark:text-[#F5F5F7]'
              }`}
            />
            {!isReadOnly && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="hidden group-hover/task:flex items-center gap-0.5 shrink-0"
              >
                <button
                  type="button"
                  title="Move up"
                  onClick={() => moveTask(task.id, -1)}
                  className="p-0.5 text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-white"
                >
                  <SFArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Move down"
                  onClick={() => moveTask(task.id, 1)}
                  className="p-0.5 text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-white"
                >
                  <SFArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Delete task"
                  onClick={() => removeTask(task.id)}
                  className="p-0.5 text-[#8E8E93] hover:text-[#FF3B30] dark:hover:text-[#FF453A]"
                >
                  <SFTrash className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ))}
        {visibleTasks.length === 0 && (
          <p className="font-sf-compact text-[12px] text-[#8E8E93] dark:text-[#6E6E73] py-2">
            {tasks.length > 0 ? 'All tasks completed.' : 'No tasks yet.'}
          </p>
        )}
      </div>

      {/* Add Task Input */}
      {!isReadOnly && (
        <div className="flex items-center gap-2 pt-3 mt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
          <SFPlus className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF] shrink-0" />
          <SmartInput
            type="text"
            dir="auto"
            value={newTaskText}
            placeholder="New Reminder…"
            onPointerDown={(e) => {
              if (e.currentTarget.contains(document.activeElement)) e.stopPropagation();
            }}
            onChange={(e) => setNewTaskText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addTask();
              }
            }}
            className="flex-1 min-w-0 bg-transparent font-sf-pro text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#8E8E93] focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};
