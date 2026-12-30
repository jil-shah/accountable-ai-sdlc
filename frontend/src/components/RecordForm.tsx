import { useState } from 'react'
import { request, useResource } from '../api'
import { useToday } from '../dates'
import { contactsForOrganization, statuses, type Contact } from '../features/contacts/api'
import {
  dollarInput,
  isClosed,
  stageDefaults,
  stages,
  type Deal,
  type Stage,
} from '../features/deals/api'
import type { Organization } from '../features/organizations/api'
import { Dialog, Field, SaveActions, useFormSave } from './Dialog'
import { LoadState } from './layout'

export type RecordKind = 'organizations' | 'contacts' | 'deals'
export type CRMRecord = Organization | Contact | Deal
export const singular = { organizations: 'organization', contacts: 'contact', deals: 'deal' }

interface FormProps {
  kind: RecordKind
  record?: CRMRecord
  organizationId?: number
  contactId?: number
  defaultStage?: Stage
  onClose: () => void
  onSaved: () => void
}

export function RecordForm(props: FormProps) {
  const title = (props.record ? 'Edit ' : 'Add ') + singular[props.kind]
  if (props.kind === 'organizations')
    return <RecordFields {...props} title={title} organizations={[]} contacts={[]} />
  return <RelatedForm {...props} title={title} />
}

function RelatedForm(props: FormProps & { title: string }) {
  const organizations = useResource<Organization[]>('/organizations')
  if (props.kind === 'deals') return <DealForm {...props} organizations={organizations} />
  if (!organizations.data)
    return (
      <Dialog title={props.title} onClose={props.onClose}>
        <LoadState error={organizations.error} retry={organizations.reload} />
      </Dialog>
    )
  return <RecordFields {...props} organizations={organizations.data} contacts={[]} />
}

function DealForm(
  props: FormProps & {
    title: string
    organizations: ReturnType<typeof useResource<Organization[]>>
  },
) {
  const contacts = useResource<Contact[]>('/contacts')
  if (!props.organizations.data || !contacts.data)
    return (
      <Dialog title={props.title} onClose={props.onClose}>
        <LoadState
          error={props.organizations.error ?? contacts.error}
          retry={() => {
            props.organizations.reload()
            contacts.reload()
          }}
        />
      </Dialog>
    )
  return (
    <RecordFields {...props} organizations={props.organizations.data} contacts={contacts.data} />
  )
}

function contactFields(contact?: Contact) {
  return {
    status: contact?.status ?? 'Lead',
    job_title: contact?.job_title ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
  }
}

function dealFields(deal?: Deal, contactId?: number, defaultStage?: Stage) {
  return {
    main_contact_id: String(deal?.main_contact_id ?? contactId ?? ''),
    stage: deal?.stage ?? defaultStage ?? 'New',
    value: deal ? dollarInput(deal.value_cents) : '',
    probability: deal ? String(deal.probability_bps / 100) : '',
    expected_close_date: deal?.expected_close_date ?? '',
    actual_close_date: deal?.actual_close_date ?? '',
  }
}

function organizationFields(organization?: Organization) {
  return {
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  }
}

function initialFields(
  record?: CRMRecord,
  organizationId?: number,
  contactId?: number,
  defaultStage?: Stage,
) {
  const parent = record && 'organization_id' in record ? record.organization_id : organizationId
  return {
    name: record?.name ?? '',
    organization_id: String(parent ?? ''),
    ...organizationFields(record && 'industry' in record ? record : undefined),
    ...contactFields(record && 'status' in record ? record : undefined),
    ...dealFields(record && 'stage' in record ? record : undefined, contactId, defaultStage),
  }
}

function dealRules(deal: Deal | undefined, form: ReturnType<typeof initialFields>, today: string) {
  const closed = isClosed(form.stage)
  const closedSwitch = deal && isClosed(deal.stage) && closed && form.stage !== deal.stage
  const manualProbability = deal && !closed && form.stage === deal.stage
  const actual = closedSwitch ? (deal.actual_close_date ?? today) : form.actual_close_date || today
  return { closed, closedSwitch, manualProbability, actual }
}

function RecordFields({
  kind,
  record,
  organizationId,
  contactId,
  defaultStage,
  title,
  organizations,
  contacts,
  onClose,
  onSaved,
}: FormProps & {
  title: string
  organizations: Organization[]
  contacts: Contact[]
}) {
  const deal = record && 'stage' in record ? record : undefined
  const today = useToday()
  const [form, setForm] = useState(() =>
    initialFields(record, organizationId, contactId, defaultStage),
  )
  const { busy, error, submit } = useFormSave(onSaved)
  const errors = error?.fields ?? {}
  const { closed, closedSwitch, manualProbability, actual } = dealRules(deal, form, today)
  const options = contactsForOrganization(contacts, form.organization_id)

  function field<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function body() {
    const { name, website, industry, notes, status, job_title, email, phone, stage, value } = form
    const organization_id = Number(form.organization_id) || null
    if (kind === 'organizations') return { name, website: website || null, industry, notes }
    if (kind === 'contacts') return { name, organization_id, status, job_title, email, phone }
    return {
      name,
      organization_id,
      stage,
      value,
      main_contact_id: Number(form.main_contact_id) || null,
      ...(manualProbability ? { probability: form.probability } : {}),
      ...(closed && !closedSwitch ? { actual_close_date: actual } : {}),
      ...(!closed ? { expected_close_date: form.expected_close_date || null } : {}),
    }
  }

  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <form
        noValidate
        onSubmit={(event) =>
          void submit(event, () =>
            request('/' + kind + (record ? '/' + record.id : ''), record ? 'PUT' : 'POST', body()),
          )
        }
      >
        <fieldset disabled={busy}>
          <Field label="Name" error={errors.name}>
            <input required value={form.name} onChange={(e) => field('name', e.target.value)} />
          </Field>
          {kind === 'organizations' ? (
            <>
              <Field label="Website" error={errors.website}>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => field('website', e.target.value)}
                  placeholder="https://"
                />
              </Field>
              <Field label="Industry" error={errors.industry}>
                <input value={form.industry} onChange={(e) => field('industry', e.target.value)} />
              </Field>
              <Field label="Notes" error={errors.notes}>
                <textarea value={form.notes} onChange={(e) => field('notes', e.target.value)} />
              </Field>
            </>
          ) : (
            <Field label="Organization" error={errors.organization_id}>
              <select
                required
                value={form.organization_id}
                onChange={(e) => {
                  const organization_id = e.target.value
                  setForm((current) => ({ ...current, organization_id, main_contact_id: '' }))
                }}
              >
                <option value="">Choose organization</option>
                {organizations.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {kind === 'contacts' && (
            <>
              <Field label="Status" error={errors.status}>
                <select
                  value={form.status}
                  onChange={(e) => field('status', e.target.value as Contact['status'])}
                >
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </Field>
              <Field label="Job title" error={errors.job_title}>
                <input
                  value={form.job_title}
                  onChange={(e) => field('job_title', e.target.value)}
                />
              </Field>
              <Field label="Email" error={errors.email}>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => field('email', e.target.value)}
                />
              </Field>
              <Field label="Phone" error={errors.phone}>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => field('phone', e.target.value)}
                />
              </Field>
            </>
          )}
          {kind === 'deals' && (
            <>
              <Field label="Main contact" error={errors.main_contact_id}>
                <select
                  value={form.main_contact_id}
                  onChange={(e) => field('main_contact_id', e.target.value)}
                >
                  <option value="">No main contact</option>
                  {options.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="field-pair">
                <Field label="Stage" error={errors.stage}>
                  <select
                    value={form.stage}
                    onChange={(e) => field('stage', e.target.value as Stage)}
                  >
                    {stages.map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Value (USD)" error={errors.value}>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.value}
                    onChange={(e) => field('value', e.target.value)}
                  />
                </Field>
              </div>
              <div className="field-pair">
                <Field label="Probability (%)" error={errors.probability}>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    readOnly={!manualProbability}
                    value={manualProbability ? form.probability : stageDefaults[form.stage] / 100}
                    onChange={(e) => field('probability', e.target.value)}
                  />
                </Field>
                {closed ? (
                  <Field label="Actual close date" error={errors.actual_close_date}>
                    <input
                      type="date"
                      key="actual"
                      readOnly={Boolean(closedSwitch)}
                      value={actual}
                      onChange={(e) => field('actual_close_date', e.target.value)}
                    />
                  </Field>
                ) : (
                  <Field label="Expected close date" error={errors.expected_close_date}>
                    <input
                      type="date"
                      key="expected"
                      value={form.expected_close_date}
                      onChange={(e) => field('expected_close_date', e.target.value)}
                    />
                  </Field>
                )}
              </div>
            </>
          )}
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error.message}
          </p>
        )}
        <SaveActions onClose={onClose} busy={busy} />
      </form>
    </Dialog>
  )
}
