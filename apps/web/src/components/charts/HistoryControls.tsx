import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ActionButton } from '../ui/ActionButton.js';
import { CheckboxField, ErrorSummary, Field, SelectField } from '../ui/Fields.js';
import { PaginationControls } from '../ui/Navigation.js';
import {
  validateHistoryDraft,
  type HistoryDraft,
  type HistoryFormErrors,
  type HistoryReadIntent,
} from './history-request.js';

export function HistoryControls(props: {
  draft: HistoryDraft;
  choices: readonly { associationId: string; label: string }[];
  serverAsOf: string;
  pending: boolean;
  nextCursor: string | null;
  paginationScopeLabel: string;
  onDraftChange: (draft: HistoryDraft) => void;
  onApply: (request: HistoryReadIntent) => void;
  onNext: (cursor: string) => void;
}) {
  const prefix = useId();
  const ids = {
    start: prefix + '-start',
    end: prefix + '-end',
    series: prefix + '-series',
    mode: prefix + '-mode',
    bucket: prefix + '-bucket',
  };
  const [errors, setErrors] = useState<HistoryFormErrors>({});
  const summary = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (Object.keys(errors).length) summary.current?.focus();
  }, [errors]);
  const update = (draft: HistoryDraft) => {
    if (!props.pending) {
      setErrors({});
      props.onDraftChange(draft);
    }
  };
  const labels = {
    start: 'Range start',
    end: 'Range end',
    series: 'History sources',
    mode: 'History mode',
    bucket: 'Aggregation interval',
  };
  return (
    <form
      noValidate
      aria-label="History range and sources"
      className="pt-stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (props.pending) return;
        const result = validateHistoryDraft(
          props.draft,
          props.choices.map((value) => value.associationId),
          props.serverAsOf,
        );
        if (!result.ok) {
          setErrors(result.errors);
          return;
        }
        setErrors({});
        props.onApply(result.request);
      }}
    >
      <p>
        Select at most eight compatible sources and a range up to 366 days. End time is exclusive.
        This control prepares a read intent; it does not collect prices.
      </p>
      <ErrorSummary
        ref={summary}
        errors={(Object.keys(errors) as (keyof HistoryFormErrors)[]).map((key) => ({
          id: ids[key],
          label: labels[key],
          message: errors[key] ?? '',
        }))}
      />
      {(['start', 'end'] as const).map((key) => (
        <Field
          key={key}
          id={ids[key]}
          label={labels[key] + ' (UTC)'}
          required
          description="Enter the date and time in UTC, not your device timezone."
          {...(errors[key] ? { error: errors[key] } : {})}
        >
          <input
            className="pt-input"
            id={ids[key]}
            type="datetime-local"
            step="0.001"
            required
            disabled={props.pending}
            value={key === 'start' ? props.draft.startLocal : props.draft.endLocal}
            aria-invalid={!!errors[key] || undefined}
            aria-describedby={ids[key] + '-help' + (errors[key] ? ' ' + ids[key] + '-error' : '')}
            onChange={(event) =>
              update({
                ...props.draft,
                [key === 'start' ? 'startLocal' : 'endLocal']: event.target.value,
              })
            }
          />
        </Field>
      ))}
      <fieldset
        id={ids.series}
        tabIndex={-1}
        disabled={props.pending}
        aria-describedby={errors.series ? ids.series + '-error' : undefined}
      >
        <legend>History sources (choose one to eight)</legend>
        {props.choices.map((choice) => (
          <CheckboxField
            key={choice.associationId}
            label={choice.label}
            checked={props.draft.associationIds.includes(choice.associationId)}
            onValueChange={(checked) =>
              update({
                ...props.draft,
                associationIds: checked
                  ? [...props.draft.associationIds, choice.associationId]
                  : props.draft.associationIds.filter((id) => id !== choice.associationId),
              })
            }
          />
        ))}
        {errors.series && (
          <p id={ids.series + '-error'} className="pt-field-error">
            {errors.series}
          </p>
        )}
      </fieldset>
      <SelectField
        id={ids.mode}
        label="History mode"
        value={props.draft.mode}
        required
        disabled={props.pending}
        options={[
          { id: 'raw', label: 'Actual observations (paged)' },
          { id: 'aggregated', label: 'Aggregate bins' },
        ]}
        {...(errors.mode ? { error: errors.mode } : {})}
        onValueChange={(value) => {
          if (value === '' || value === 'raw' || value === 'aggregated')
            update({ ...props.draft, mode: value });
        }}
      />
      {props.draft.mode === 'aggregated' && (
        <SelectField
          id={ids.bucket}
          label="Aggregation interval"
          value={props.draft.bucket}
          required
          disabled={props.pending}
          {...(errors.bucket ? { error: errors.bucket } : {})}
          options={[
            { id: 'auto', label: 'Backend-selected interval' },
            { id: '1h', label: 'One hour' },
            { id: '6h', label: 'Six hours' },
            { id: '1d', label: 'One day' },
            { id: '7d', label: 'Seven days (Monday UTC anchor)' },
          ]}
          onValueChange={(value) => {
            if (
              value === '' ||
              value === 'auto' ||
              value === '1h' ||
              value === '6h' ||
              value === '1d' ||
              value === '7d'
            )
              update({ ...props.draft, bucket: value });
          }}
        />
      )}
      <ActionButton
        type="submit"
        label="Apply history range"
        busy={props.pending}
        busyLabel="Preparing history…"
      />
      {props.draft.mode === 'raw' && (
        <PaginationControls
          scopeLabel={props.paginationScopeLabel}
          pending={props.pending}
          nextCursor={props.nextCursor}
          onNext={props.onNext}
        />
      )}
    </form>
  );
}
