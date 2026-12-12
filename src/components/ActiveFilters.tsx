import React, { useLayoutEffect, useRef } from 'react';
import { Tag, Button } from 'antd';
import { ClearOutlined, CloseOutlined } from '@ant-design/icons';
import type { FilterState } from '../types/movie';
import { buildFilterChips } from '../utils/filterChips';

interface ActiveFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onClearAll: () => void;
  /**
   * Where keyboard focus goes once no chip is left (the last chip removed, or "Clear all"): the
   * page's filter control. The chip row isn't rendered then, so it can't keep focus itself.
   */
  focusWhenEmpty?: () => void;
}

/** A removal waiting for its re-render: the removed chip's index (-1 = "Clear all") and the chip count before it. */
interface PendingFocus { index: number; count: number }

const ActiveFilters: React.FC<ActiveFiltersProps> = ({ filters, onChange, onClearAll, focusWhenEmpty }) => {
  const chips = buildFilterChips(filters, onChange);
  const listRef = useRef<HTMLDivElement>(null);
  const pending = useRef<PendingFocus | null>(null);

  // A pressed remove button unmounts with its chip, which would drop focus to the page body. Once
  // the list has re-rendered without it, focus the chip that took its place, else the one before
  // it, else hand off to the page (keyboard-focus-journeys). Runs after every commit, but acts only
  // on the commit that removed chips.
  useLayoutEffect(() => {
    const wanted = pending.current;
    if (wanted === null || chips.length >= wanted.count) return;
    pending.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('.chip-remove-button');
    const target = wanted.index >= 0 && buttons && buttons.length > 0 ? buttons[Math.min(wanted.index, buttons.length - 1)] : undefined;
    if (target) target.focus();
    else focusWhenEmpty?.();
  });

  if (chips.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 16 }}>
      {/* A named list of chips, each with a real remove button: Ant's own Tag close icon is
          tabIndex=-1 and every one is named "Close" (B28). */}
      <div ref={listRef} role="list" aria-label="Active filters" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {chips.map((chip, index) => (
          <Tag key={chip.key} role="listitem" color="blue">
            {chip.label}
            <button
              type="button"
              className="chip-remove-button"
              aria-label={`Remove ${chip.label}`}
              title={`Remove ${chip.label}`}
              onClick={() => {
                pending.current = { index, count: chips.length };
                chip.onClose();
              }}
            >
              <CloseOutlined aria-hidden="true" />
            </button>
          </Tag>
        ))}
      </div>
      <Button
        icon={<ClearOutlined />}
        onClick={() => {
          pending.current = { index: -1, count: chips.length };
          onClearAll();
        }}
        size="small"
        type="text"
        title="Clear all filters"
      >
        Clear all
      </Button>
    </div>
  );
};

export default ActiveFilters;
