'use client';

import { useTranslations } from 'next-intl';
import { Input } from '@rahat-ui/shadcn/components/input';
import {
  TableBody,
  TableCell,
  Table as TableComponent,
  TableHead,
  TableHeader,
  TableRow,
} from '@rahat-ui/shadcn/components/table';
import { ScrollArea } from '@rahat-ui/shadcn/src/components/ui/scroll-area';
import { User } from '@rumsan/sdk/types';
import { Table, flexRender } from '@tanstack/react-table';
import { useRouter } from 'next/navigation';
import ViewColumns from '../projects/components/view.columns';
import { Button } from '@rahat-ui/shadcn/src/components/ui/button';
import { Plus } from 'lucide-react';
import { GlobalCan } from '../../components/global-can';
import { ACTIONS, SUBJECTS } from '../../constants/ability.constants';

type IProps = {
  table: Table<User>;
};

export default function UsersTable({ table }: IProps) {
  const t = useTranslations('USERS_LIST');
  const tg = useTranslations('GLOBAL');
  const router = useRouter();

  return (
    <>
      <div className="p-4 border rounded-sm ">
        <div className="flex items-center space-x-2 mb-2">
          <Input
            placeholder={t('SEARCH_USER')}
            value={(table.getColumn('name')?.getFilterValue() as string) ?? ''}
            onChange={(event) =>
              table.getColumn('name')?.setFilterValue(event.target.value)
            }
            className="rounded"
          />
          <ViewColumns table={table} />
          <GlobalCan action={ACTIONS.CREATE} subject={SUBJECTS.USER}>
            <Button
              variant={'default'}
              type="button"
              onClick={() => router.push('/users/add')}
            >
              <Plus size={18} className="mr-1" /> {t('CREATE_USER')}
            </Button>
          </GlobalCan>
        </div>
        <div>
          <ScrollArea className="h-[calc(100vh-303px)]">
            <TableComponent>
              <TableHeader className="bg-card sticky top-0">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && 'selected'}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={table.getAllColumns().length}
                      className="h-24 text-center"
                    >
                      {tg('NO_RESULTS')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </TableComponent>
          </ScrollArea>
        </div>
      </div>
    </>
  );
}
