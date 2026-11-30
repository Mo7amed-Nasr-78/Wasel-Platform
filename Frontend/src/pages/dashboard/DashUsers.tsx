import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useUsers } from "@/api/hooks/user/useUsers";
import type { User } from "@/shared/interfaces/Interfaces";
import Loader from "@/components/Loader";
import DashHeader from "./components/DashHeader";
import { ReusableDataTable } from "./components/ReusableDataTable";
import {
	PiMagnifyingGlass,
	PiCheckCircle,
	PiClock,
} from "react-icons/pi";

const roleLabel: Record<string, string> = {
	MANUFACTURER: "صاحب بضائع",
	INDEPENDENT_CARRIER: "سائق شاحنة",
	CARRIER_COMPANY: "شركة شحن",
	ADMIN: "مدير",
};

const roleColor: Record<string, string> = {
	MANUFACTURER: "bg-amber-100 text-amber-700",
	INDEPENDENT_CARRIER: "bg-emerald-100 text-emerald-700",
	CARRIER_COMPANY: "bg-blue-100 text-blue-700",
	ADMIN: "bg-purple-100 text-purple-700",
};

const formatDate = (iso?: string) => {
	if (!iso) return "-";
	return new Date(iso).toLocaleDateString("ar-EG", {
		year: "numeric",
		month: "short",
		day: "numeric",
	});
};

function DashUsers() {
	const { data, isLoading, error } = useUsers();
	const [search, setSearch] = useState("");

	const rawUsers: User[] =
		data?.data || [];
	const users = rawUsers.filter((user) => {
		if (!search.trim()) return true;
		const q = search.toLowerCase();
		const name = `${user.profile?.first_name || ""} ${
			user.profile?.last_name || ""
		}`.toLowerCase();
		return (
			name.includes(q) ||
			(user.profile.username || "").toLowerCase().includes(q) ||
			(user.email || "").toLowerCase().includes(q)
		);
	});
	const columns = useMemo<ColumnDef<User>[]>(
		() => [
			{
				id: "user",
				header: "المستخدم",
				cell: ({ row }) => {
					const user = row.original;
					const profile = user.profile;
					const displayName =
						profile?.first_name && profile?.last_name
							? `${profile.first_name} ${profile.last_name}`
							: profile?.username || "-";

					return (
						<div className="flex items-center gap-3">
							<img
								src={
									profile?.picture ||
									"https://via.placeholder.com/40x40?text=U"
								}
								alt={displayName}
								className="h-9 w-9 shrink-0 rounded-full border border-(--tertiary-color)/40 object-cover"
							/>
							<div>
								<p className="font-main text-sm font-medium text-(--primary-text)">
									{displayName}
								</p>
								<p className="font-main text-xs text-(--secondary-text)">
									{user.email || profile?.phone || "-"}
								</p>
							</div>
						</div>
					);
				},
			},
			{
				id: "role",
				header: "الدور",
				cell: ({ row }) => {
					const user = row.original;
					const role = user.profile?.role || "";

					return (
						<span
							className={`inline-flex rounded-md px-2.5 py-1 text-xs font-medium ${
								roleColor[role] ||
								"bg-gray-100 text-gray-700"
							}`}
						>
							{roleLabel[role]}
						</span>
					);
				},
			},
			{
				id: "active",
				header: "الحالة",
				cell: ({ row }) => {
					const isActive = !!row.original.profile?.isActive;

					return (
						<span
							className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
								isActive
									? "bg-emerald-100 text-emerald-700"
									: "bg-slate-100 text-slate-600"
							}`}
						>
							<span
								aria-hidden="true"
								className={`h-2 w-2 rounded-full ${
									isActive ? "bg-emerald-500" : "bg-slate-400"
								}`}
							/>
							{isActive ? "نشط" : "غير نشط"}
						</span>
					);
				},
			},
			{
				id: "verification",
				header: "التوثيق",
				cell: ({ row }) => {
					const isVerified = !!row.original.profile?.verify;

					return (
						<span
							className={`inline-flex items-center gap-1 text-xs font-medium ${
								isVerified
									? "text-green-600"
									: "text-yellow-600"
							}`}
						>
							{isVerified ? (
								<PiCheckCircle className="h-4 w-4" />
							) : (
								<PiClock className="h-4 w-4" />
							)}
							{isVerified ? "موثق" : "غير موثق"}
						</span>
					);
				},
			},
			{
				id: "createdAt",
				header: "تاريخ الإنشاء",
				cell: ({ row }) => (
					<span className="font-main text-sm text-(--secondary-text)">
						{formatDate(
							row.original.profile?.createdAt ||
								row.original.createdAt,
						)}
					</span>
				),
			},
		],
		[],
	);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center h-screen">
				<Loader />
			</div>
		);
	}

	if (error) {
		return (
			<div className="flex flex-col items-center justify-center h-screen gap-4">
				<p className="text-red-500 text-lg">
					حدث خطأ أثناء تحميل المستخدمين
				</p>
				<p className="text-gray-600">
					{(error as Error).message}
				</p>
			</div>
		);
	}

	return (
		<div className="w-full h-full overflow-hidden flex flex-col">
			<DashHeader title="المستخدمين" />

			{/* Toolbar */}
			<div className="mb-4 flex items-center justify-between gap-3">
				<div className="relative flex-1 max-w-sm">
					<PiMagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--secondary-text)" />
					<input
						type="text"
						value={search}
						onChange={(e) => setSearch(e.target.value)}
						placeholder="ابحث بالاسم أو البريد..."
						className="h-10 w-full rounded-lg border border-(--tertiary-color)/40 bg-(--secondary-color) pr-9 pl-3 text-sm placeholder:text-(--secondary-text) focus:outline-none focus:ring-2 focus:ring-(--primary-color)"
					/>
				</div>
				<span className="text-sm text-(--secondary-text)">
					إجمالي المستخدمين:{" "}
					<span className="font-semibold text-(--primary-text)">
						{rawUsers.length}
					</span>
				</span>
			</div>

			<div className="flex min-h-0 flex-1 flex-col">
				{users.length === 0 ? (
					<div className="flex h-full items-center justify-center rounded-xl border border-(--tertiary-color)/30 bg-(--secondary-color)">
						<p className="text-gray-500 text-lg">
							لا توجد مستخدمين
						</p>
					</div>
				) : (
					<ReusableDataTable
						data={users}
						columns={columns}
						getRowId={(user) => user.id}
						totalLabel="مستخدم"
					/>
				)}
			</div>
		</div>
	);
}

export default DashUsers;