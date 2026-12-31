'use client';

import React from 'react';

import { Customer, CustomerSource, useUpdateCustomer } from '@rahat-ui/query';
import { Button } from '@rahat-ui/shadcn/components/button';
import { Input } from '@rahat-ui/shadcn/components/input';
import { Label } from '@rahat-ui/shadcn/components/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@rahat-ui/shadcn/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@rahat-ui/shadcn/src/components/ui/select';
import { format } from 'date-fns';
import { UUID } from 'crypto';

type Props = {
  projectUUID: UUID;
  customer: Customer;
  onClose: () => void;
};

const toFormValues = (customer: Customer) => ({
  name: customer.name ?? '',
  phone: customer.phone ?? '',
  email: customer.extras?.email ?? '',
  channel: customer.extras?.channel ?? '',
  location: customer.location ?? '',
  source: customer.source as string,
  bdm: customer.bdm ?? '',
  bde: customer.bde ?? '',
  lastPurchaseDate: customer.lastPurchaseDate
    ? format(new Date(customer.lastPurchaseDate), 'yyyy-MM-dd')
    : '',
});

type FormValues = ReturnType<typeof toFormValues>;

const TEXT_FIELDS: { key: keyof FormValues; label: string }[] = [
  { key: 'email', label: 'Email' },
  { key: 'channel', label: 'Channel' },
  { key: 'location', label: 'Region' },
  { key: 'bdm', label: 'BDM' },
  { key: 'bde', label: 'BDE' },
];

export default function EditCustomerDialog({
  projectUUID,
  customer,
  onClose,
}: Props) {
  const initial = React.useMemo(() => toFormValues(customer), [customer]);
  const [values, setValues] = React.useState<FormValues>(initial);
  const updateCustomer = useUpdateCustomer();

  const setValue = (key: keyof FormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  // Only what was changed is sent, so untouched fields are never re-validated
  // or overwritten.
  const changes = Object.fromEntries(
    (Object.keys(values) as (keyof FormValues)[])
      .filter((key) => values[key].trim() !== initial[key].trim())
      .map((key) => [key, values[key].trim()]),
  );
  const hasChanges = Object.keys(changes).length > 0;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!hasChanges || updateCustomer.isPending) return;
    try {
      await updateCustomer.mutateAsync({
        projectUUID,
        customerUUID: customer.uuid,
        changes,
      });
      onClose();
    } catch {
      // The hook shows the error; the dialog stays open for a correction.
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
          <DialogDescription>
            The customer code cannot be changed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="edit-code">Customer Code</Label>
              <Input
                id="edit-code"
                value={customer.customerCode}
                readOnly
                disabled
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Customer Name</Label>
              <Input
                id="edit-name"
                value={values.name}
                required
                onChange={(e) => setValue('name', e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-phone">Mobile Number</Label>
              <div className="flex gap-2">
                <Input
                  id="edit-phone"
                  value={values.phone}
                  placeholder="+ country code and number"
                  onChange={(e) => setValue('phone', e.target.value)}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={!values.phone}
                  onClick={() => setValue('phone', '')}
                >
                  Remove
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-source">Source</Label>
              <Select
                value={values.source}
                onValueChange={(value) => setValue('source', value)}
              >
                <SelectTrigger id="edit-source">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CustomerSource.PRIMARY}>
                    Primary
                  </SelectItem>
                  <SelectItem value={CustomerSource.SECONDARY}>
                    Secondary
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-last-purchase">Last Purchase Date</Label>
              <Input
                id="edit-last-purchase"
                type="date"
                max={format(new Date(), 'yyyy-MM-dd')}
                value={values.lastPurchaseDate}
                onChange={(e) => setValue('lastPurchaseDate', e.target.value)}
              />
            </div>

            {TEXT_FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={`edit-${key}`}>{label}</Label>
                <Input
                  id={`edit-${key}`}
                  value={values[key]}
                  onChange={(e) => setValue(key, e.target.value)}
                />
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!hasChanges || updateCustomer.isPending}
            >
              {updateCustomer.isPending ? 'Saving...' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
