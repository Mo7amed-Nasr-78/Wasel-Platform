import { useState } from "react";
import {
	flexRender,
	getCoreRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	useReactTable,
	type ColumnDef,
	type RowData,
	type SortingState,
} from "@tanstack/react-table";
import { PiCaretLeft, PiCaretRight } from "react-icons/pi";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

interface ReusableDataTableProps<TData extends RowData> {
	data: TData[];
	columns: ColumnDef<TData, unknown>[];
	pageSize?: number;
	totalLabel?: string;
	getRowId?: (row: TData) => string;
	getRowClassName?: (row: TData) => string | undefined;
	className?: string;
}

export function ReusableDataTable<TData extends RowData>({
	data,
	columns,
	pageSize = 10,
	totalLabel = "نتيجة",
	getRowId,
	getRowClassName,
	className,
}: ReusableDataTableProps<TData>) {
	const [sorting, setSorting] = useState<SortingState>([]);
	const table = useReactTable({
		data,
		columns,
		getRowId: getRowId ? (row) => getRowId(row) : undefined,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		state: {
			sorting,
		},
		initialState: {
			pagination: {
				pageSize,
			},
		},
	});

	return (
		<div
			className={cn(
				"flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-(--tertiary-color)/30 bg-(--secondary-color)",
				className,
			)}
		>
			<div className="min-h-0 flex-1 overflow-auto">
				<Table dir="rtl" className="h-full">
					<TableHeader className="bg-(--tertiary-color)/10">
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow
								key={headerGroup.id}
								className="border-b border-(--tertiary-color)/50 hover:bg-transparent"
							>
								{headerGroup.headers.map((header) => (
									<TableHead
										key={header.id}
										className="font-main px-4 py-3 text-right font-semibold text-(--primary-text)"
									>
										{header.isPlaceholder
											? null
											: flexRender(
													header.column.columnDef
														.header,
													header.getContext(),
												)}
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows.map((row) => (
							<TableRow
								key={row.id}
								className={cn(
									"border-b border-(--tertiary-color)/30 transition-colors hover:bg-(--tertiary-color)/5",
									getRowClassName?.(row.original),
								)}
							>
								{row.getVisibleCells().map((cell) => (
									<TableCell
										key={cell.id}
										className="px-4 py-3 font-main text-(--primary-text)"
									>
										{flexRender(
											cell.column.columnDef.cell,
											cell.getContext(),
										)}
									</TableCell>
								))}
							</TableRow>
						))}
					</TableBody>
				</Table>
			</div>

			<div className="flex items-center justify-between gap-3 border-t border-(--tertiary-color)/20 p-3">
				<p className="font-main text-sm text-(--secondary-text)">
					الصفحة{" "}
					<span className="font-semibold text-(--primary-text)">
						{table.getState().pagination.pageIndex + 1}
					</span>{" "}
					من{" "}
					<span className="font-semibold text-(--primary-text)">
						{table.getPageCount()}
					</span>{" "}
					<span className="hidden sm:inline">
						- إجمالي{" "}
						<span className="font-semibold text-(--primary-color)">
							{data.length.toLocaleString("ar-EG")}
						</span>{" "}
						{totalLabel}
					</span>
				</p>
				<div className="flex shrink-0 items-center gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => table.previousPage()}
						disabled={!table.getCanPreviousPage()}
						className="font-main"
					>
						<PiCaretRight className="mr-1" />
						السابق
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => table.nextPage()}
						disabled={!table.getCanNextPage()}
						className="font-main"
					>
						التالي
						<PiCaretLeft className="ml-1" />
					</Button>
				</div>
			</div>
		</div>
	);
}
