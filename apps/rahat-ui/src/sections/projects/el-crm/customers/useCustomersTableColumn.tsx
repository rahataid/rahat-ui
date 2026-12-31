import {
  CustomerCategory,
  CustomerSource,
  useDeleteCustomer,
} from '@rahat-ui/query';
import { Badge } from '@rahat-ui/shadcn/src/components/ui/badge';
import { Button } from '@rahat-ui/shadcn/components/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@rahat-ui/shadcn/src/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@rahat-ui/shadcn/src/components/ui/tooltip';
import { ColumnDef } from '@tanstack/react-table';
import { UUID } from 'crypto';
import { Pencil, Trash2 } from 'lucide-react';
import { formatDateTime } from 'apps/rahat-ui/src/utils';
import { useParams, useRouter } from 'next/navigation';

interface CustomerTableRow {
  uuid: UUID;
  bde: string;
  bdm: string;
  customerCode: string;
  name: string;
  phone: string;
  email: string;
  channel: string;
  location: string;
  source: CustomerSource;
  lastPurchaseDate: Date;
  category: CustomerCategory;
  lastMessageSent: Date;
}

export const useCustomersTableColumn = (
  onEdit: (customerUUID: UUID) => void,
) => {
  const { id } = useParams();
  const router = useRouter();
  const deleteCustomer = useDeleteCustomer();

  const getCategoryBadgeVariant = (category: string) => {
    switch (category) {
      case CustomerCategory.ACTIVE:
        return 'success' as const;
      case CustomerCategory.INACTIVE:
        return 'secondary' as const;
      case CustomerCategory.NEWLY_INACTIVE:
        return 'destructive' as const;
      default:
        return 'secondary' as const;
    }
  };

  const columns: ColumnDef<CustomerTableRow>[] = [
    {
      accessorKey: 'bdm',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          BDM
        </span>
      ),
      cell: ({ row }) => {
        const value = row.getValue('bdm') as string;
        return (
          <span className="text-sm font-medium">
            {value || <span className="text-muted-foreground/60">—</span>}
          </span>
        );
      },
    },
    {
      accessorKey: 'bde',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          BDE
        </span>
      ),
      cell: ({ row }) => {
        const value = row.getValue('bde') as string;
        return (
          <span className="text-sm font-medium">
            {value || <span className="text-muted-foreground/60">—</span>}
          </span>
        );
      },
    },
    {
      accessorKey: 'customerCode',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Code
        </span>
      ),
      cell: ({ row }) => (
        <span className="text-sm font-mono text-muted-foreground">
          {row.getValue('customerCode')}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Customer Name
        </span>
      ),
      cell: ({ row }) => {
        const name = row.getValue('name') as string;
        if (!name) return <span className="text-muted-foreground/60">—</span>;
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-sm font-medium text-foreground truncate max-w-[200px] block cursor-default">
                {name}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{name}</p>
            </TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: 'phone',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Phone
        </span>
      ),
      cell: ({ row }) => {
        const val = row.getValue('phone') as string;
        return (
          <span className="text-sm tabular-nums">
            {val || <span className="text-muted-foreground/60">—</span>}
          </span>
        );
      },
    },
    {
      accessorKey: 'email',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Email
        </span>
      ),
      cell: ({ row }) => {
        const email = row.getValue('email') as string;
        if (!email) return <span className="text-muted-foreground/60">—</span>;
        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="text-sm truncate max-w-[180px] block cursor-default">
                {email}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{email}</p>
            </TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: 'channel',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Channel
        </span>
      ),
      cell: ({ row }) => {
        const val = row.getValue('channel') as string;
        return val ? (
          <span className="text-sm">{val}</span>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        );
      },
    },
    {
      accessorKey: 'location',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Region
        </span>
      ),
      cell: ({ row }) => {
        const val = row.getValue('location') as string;
        return val ? (
          <span className="text-sm">{val}</span>
        ) : (
          <span className="text-muted-foreground/60">—</span>
        );
      },
    },
    {
      accessorKey: 'source',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Source
        </span>
      ),
      cell: ({ row }) => {
        const source = row.getValue('source') as string;
        return (
          <Badge
            variant={
              source === CustomerSource.PRIMARY ? 'default' : 'secondary'
            }
          >
            {source}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'lastPurchaseDate',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Last Purchase
        </span>
      ),
      cell: ({ row }) => {
        const date = row.getValue('lastPurchaseDate') as string;
        if (!date) return <span className="text-muted-foreground/60">—</span>;
        const formatted = new Date(date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        return <span className="text-sm tabular-nums">{formatted}</span>;
      },
    },
    {
      accessorKey: 'category',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Category
        </span>
      ),
      cell: ({ row }) => {
        const category = row.getValue('category') as string;
        const variant = getCategoryBadgeVariant(category);
        return (
          <Badge variant={variant}>{category?.split('_').join(' ')}</Badge>
        );
      },
    },
    {
      accessorKey: 'lastMessageSent',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Last Message Sent
        </span>
      ),
      cell: ({ row }) => {
        const date = row.getValue('lastMessageSent') as string;
        if (!date) return <span className="text-muted-foreground/60">—</span>;
        const { dateStr, timeStr } = formatDateTime(date);
        return (
          <span className="text-sm tabular-nums whitespace-nowrap">
            {dateStr}
            <span className="text-muted-foreground ml-1">{timeStr}</span>
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: () => (
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Actions
        </span>
      ),
      cell: ({ row }) => {
        const { uuid, name, customerCode } = row.original;
        const isDeleting =
          deleteCustomer.isPending &&
          deleteCustomer.variables?.customerUUID === uuid;
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(uuid)}
              aria-label={`Edit customer ${name || customerCode}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isDeleting}
                  aria-label={`Delete customer ${name || customerCode}`}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Delete customer{' '}
                    <span className="text-foreground">
                      &quot;{name || customerCode}&quot;
                    </span>
                    ?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    The customer ({customerCode}) will be removed from the
                    customer list, dashboard counts and future messages. Purchase
                    and message history are kept, and re-importing this customer
                    code restores it.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() =>
                      deleteCustomer.mutate({
                        projectUUID: id as UUID,
                        customerUUID: uuid,
                      })
                    }
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      },
    },
  ];
  return columns;
};
