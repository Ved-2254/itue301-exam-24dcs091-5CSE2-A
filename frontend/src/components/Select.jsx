import { useEffect, useId, useRef, useState } from 'react';

/*
  A styled dropdown. A native <select> opens an OS-drawn list that CSS cannot style,
  so this renders its own list while keeping listbox semantics and keyboard support:
  - Button: Enter / Space / ArrowDown / ArrowUp open the list
  - List: ArrowUp / ArrowDown move (skipping disabled options), Home / End,
    Enter / Space choose, Escape closes, Tab closes and moves on
  options: [{ value, label, hint?, disabled?, tone? }]  (tone = status colour for a dot)
*/
export default function Select({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  label,
  disabled = false,
  variant = 'field',
  invalid = false,
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);
  const enabledIndexes = options.map((o, i) => (o.disabled ? null : i)).filter((i) => i !== null);

  // Close when clicking anywhere outside the component.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Move focus into the list when it opens, so arrow keys work straight away.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);

  const openList = (startAt) => {
    if (disabled) return;
    const current = options.findIndex((o) => o.value === value && !o.disabled);
    setActive(current >= 0 ? current : startAt === 'last' ? enabledIndexes.at(-1) : enabledIndexes[0]);
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
  };

  const choose = (index) => {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
  };

  const move = (step) => {
    const pos = enabledIndexes.indexOf(active);
    const next = enabledIndexes[Math.min(Math.max(pos + step, 0), enabledIndexes.length - 1)];
    if (next !== undefined) setActive(next);
  };

  const onButtonKey = (e) => {
    if (['ArrowDown', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      openList('first');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openList('last');
    }
  };

  const onListKey = (e) => {
    const actions = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => setActive(enabledIndexes[0]),
      End: () => setActive(enabledIndexes.at(-1)),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => close(),
    };
    if (e.key === 'Tab') {
      close(false);
      return;
    }
    if (actions[e.key]) {
      e.preventDefault();
      actions[e.key]();
    }
  };

  // Keep the highlighted option scrolled into view.
  useEffect(() => {
    if (open && active >= 0) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  return (
    <div ref={rootRef} className={`select select--${variant} ${open ? 'is-open' : ''} ${invalid ? 'is-invalid' : ''}`}>
      <button
        ref={buttonRef}
        type="button"
        className="select__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label ? `${label}: ${selected ? selected.label : placeholder}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openList('first'))}
        onKeyDown={onButtonKey}
      >
        {selected?.tone && <span className={`dot dot--${selected.tone}`} aria-hidden="true" />}
        <span className={selected ? 'select__value' : 'select__placeholder'}>
          {selected ? selected.label : placeholder}
        </span>
        <svg className="select__chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          className="select__list"
          role="listbox"
          tabIndex={-1}
          aria-label={label}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          onKeyDown={onListKey}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o.value === value}
              aria-disabled={o.disabled || undefined}
              className={[
                'select__option',
                i === active ? 'is-active' : '',
                o.value === value ? 'is-selected' : '',
                o.disabled ? 'is-disabled' : '',
              ].join(' ')}
              onMouseEnter={() => !o.disabled && setActive(i)}
              onMouseDown={(e) => e.preventDefault()} // keep focus in the list while clicking
              onClick={() => choose(i)}
            >
              {o.tone && <span className={`dot dot--${o.tone}`} aria-hidden="true" />}
              <span className="select__option-text">
                <span>{o.label}</span>
                {o.hint && <span className="select__hint">{o.hint}</span>}
              </span>
              {o.value === value && (
                <svg className="select__check" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
