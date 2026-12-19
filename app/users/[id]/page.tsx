"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import DashboardLayout from "@/layout/dashboard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    ChevronLeft,
    ChevronRight,
    User,
    Calendar,
    Phone,
    UserPlus,
    Clock,
    CheckCircle2,
    XCircle,
    ShieldCheck,
    History,
    Copy,
    Wallet,
    HeartHandshake,
    ArrowDownLeft,
    ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { keepPreviousData, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserWithWallet, usersService } from "@/services/users";
import { campaignService } from "@/services/campaigns";
import dayjs from "dayjs";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { MoreHorizontal } from "lucide-react";



export default function UserDetailsPage() {
    const params = useParams();
    const id = params.id as string;
    const queryClient = useQueryClient();
    const [isSuspendModalOpen, setIsSuspendModalOpen] = React.useState(false);

    const {
        data: userRes,
        isLoading,
        error,
    } = useQuery({
        queryKey: ["user", id],
        queryFn: () => usersService.getUserById(id),
    });

    const { data: campaignsRes, isLoading: isCampaignsLoading } = useQuery({
        queryKey: ["user-campaigns", id],
        queryFn: () => campaignService.getUserDonatedCampaigns({ user_id: id }),
    });

    const { data: auditsRes, isLoading: isAuditsLoading } = useQuery({
        queryKey: ["user-audits", id],
        queryFn: () => usersService.getUserAudits(id),
    });

    // Pending money (e.g. referral bonuses not yet earned) isn't in the
    // balance, so the list leaves it out.
    const [transactionsPage, setTransactionsPage] = React.useState(1);
    const {
        data: transactionsRes,
        isLoading: isTransactionsLoading,
        isFetching: isTransactionsFetching,
    } = useQuery({
        queryKey: ["user-transactions", id, transactionsPage],
        queryFn: () =>
            usersService.getUserTransactions(id, {
                exclude_status: "pending",
                per_page: "10",
                page: String(transactionsPage),
            }),
        placeholderData: keepPreviousData,
    });

    const { data: userDonationsRes, isLoading: isUserDonationsLoading } = useQuery({
        queryKey: ["user-donations", id],
        queryFn: () => usersService.getUserDonations(id),
    });

    const { data: referralsRes, isLoading: isReferralsLoading } = useQuery({
        queryKey: ["user-referrals", id],
        queryFn: () => usersService.getUserReferrals(id),
    });

    const [financialSubTab, setFinancialSubTab] = React.useState<"wallet" | "donations">("wallet");

    const user = userRes?.data;
    const donatedCampaigns = campaignsRes?.data || [];
    const audits = auditsRes?.data || [];
    const transactions = transactionsRes?.data || [];
    const transactionsMeta = transactionsRes?.meta;
    const transactionsTotal = transactionsMeta?.total ?? transactions.length;
    const transactionsLastPage = transactionsMeta?.last_page ?? 1;
    const userDonations = userDonationsRes?.data || [];
    const referrals = referralsRes?.data || [];

    const walletBalance = user?.wallet?.balance ?? 0;
    const walletCurrency = user?.wallet?.currency || "NGN";

    const totalDonationsAmount = React.useMemo(() => {
        if (user?.total_donations !== undefined && user?.total_donations !== null && user.total_donations > 0) {
            return user.total_donations;
        }
        return userDonations
            .filter((d) => d.status === "completed" || d.status === "success")
            .reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
    }, [user, userDonations]);

    const isSuspended = user?.status === "suspended";
    const isDeactivated = user?.status === "deactivated";

    const blockMutation = useMutation({
        mutationFn: () => usersService.blockUser(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["user", id] });
            queryClient.invalidateQueries({ queryKey: ["users"] });
            setIsSuspendModalOpen(false);
            toast.success("User suspended successfully");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to suspend user");
        },
    });

    const unblockMutation = useMutation({
        mutationFn: () => usersService.unblockUser(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["user", id] });
            queryClient.invalidateQueries({ queryKey: ["users"] });
            setIsSuspendModalOpen(false);
            toast.success("User unsuspended successfully");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to unsuspend user");
        },
    });

    const reactivateMutation = useMutation({
        mutationFn: () => usersService.reactivateUser(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["user", id] });
            queryClient.invalidateQueries({ queryKey: ["users"] });
            setIsSuspendModalOpen(false);
            toast.success("User reactivated successfully");
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to reactivate user");
        },
    });

    const statusActionLabel = isDeactivated
        ? "Reactivate User"
        : isSuspended
          ? "Unsuspend User"
          : "Suspend User";

    const handleConfirm = () => {
        if (isDeactivated) {
            reactivateMutation.mutate();
            return;
        }
        if (isSuspended) {
            unblockMutation.mutate();
            return;
        }
        blockMutation.mutate();
    };

    const isSubmitting =
        blockMutation.isPending ||
        unblockMutation.isPending ||
        reactivateMutation.isPending;


    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
                    <div className="flex items-center gap-2 text-sm">
                        <Link
                            href="/users"
                            className="text-[#667085] hover:text-primary transition-colors"
                        >
                            Back
                        </Link>
                        <ChevronRight className="h-4 w-4 text-[#D0D5DD]" />
                        <span className="font-semibold text-[#101828]">
                            User Details
                        </span>
                    </div>
                    <div className="flex items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
                    <div className="flex items-center gap-2 text-sm">
                        <Link
                            href="/users"
                            className="text-[#667085] hover:text-primary transition-colors"
                        >
                            Back
                        </Link>
                        <ChevronRight className="h-4 w-4 text-[#D0D5DD]" />
                        <span className="font-semibold text-[#101828]">
                            User Details
                        </span>
                    </div>
                    <div className="flex items-center justify-center h-64">
                        <p className="text-red-500">Failed to load user data</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="space-y-6 max-w-[1400px] mx-auto pb-10">
                {/* Breadcrumbs & Actions */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                        <Link
                            href="/users"
                            className="text-[#667085] hover:text-primary transition-colors"
                        >
                            Back
                        </Link>
                        <ChevronRight className="h-4 w-4 text-[#D0D5DD]" />
                        <span className="font-semibold text-[#101828]">
                            User Details
                        </span>
                    </div>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-10 w-10 text-[#667085] bg-white border border-[#EAECF0] rounded-xl hover:bg-gray-50"
                            >
                                <MoreHorizontal className="h-5 w-5" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-xl p-2">
                            <DropdownMenuItem className="rounded-lg cursor-pointer">
                                Change Role
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                                className={cn(
                                    "rounded-lg cursor-pointer font-medium",
                                    isDeactivated || isSuspended
                                        ? "text-green-600 focus:text-green-600 focus:bg-green-50"
                                        : "text-red-600 focus:text-red-600 focus:bg-red-50"
                                )}
                                onClick={() => setIsSuspendModalOpen(true)}
                            >
                                {statusActionLabel}
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8 items-start">
                    {/* Left Sidebar - Profile Information */}
                    <div className="space-y-6">
                        {/* Profile Summary Card */}
                        <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm p-8 text-center flex flex-col items-center gap-4">
                            <Avatar className="h-24 w-24 ring-4 ring-gray-50 ring-offset-0">
                                <AvatarImage
                                    src={user?.profile.avatar ?? ""}
                                    alt={user?.profile.first_name}
                                />
                                <AvatarFallback className="bg-primary/5 text-primary text-2xl font-bold">
                                    {user?.profile.first_name?.charAt(0)}{" "}
                                    {user?.profile.last_name?.charAt(0)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="space-y-1">
                                <h3 className="text-xl font-bold text-[#101828]">
                                    {user?.profile.first_name}{" "}
                                    {user?.profile.last_name}
                                </h3>
                                <p className="text-sm text-[#475467]">
                                    {user?.email}
                                </p>
                            </div>
                        </div>

                        {/* User Information Card */}
                        <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm overflow-hidden">
                            <div className="px-8 py-5 border-b border-[#EAECF0]">
                                <h4 className="font-bold text-[#101828]">
                                    User Information
                                </h4>
                            </div>
                            <div className="p-8 space-y-6">
                                <InfoItem label="Member ID" value={user?.member_id ?? ""} />
                                <InfoItem
                                    label="Account Plan"
                                    value={user?.account_type ? user.account_type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : "-"}
                                />
                                <InfoItem label="Gender" value={user?.profile?.gender ?? "-"} />
                                <InfoItem label="Date of Birth" value={user?.profile?.dob ? dayjs(user.profile.dob).format("DD MMM YYYY") : "-"} />
                                <InfoItem
                                    label="Phone Number"
                                    value={user?.phone ?? "-"}
                                />
                                <InfoItem label="Address" value={user?.profile?.address ?? "-"} />
                                <InfoItem label="Occupation" value={user?.profile?.occupation ?? "-"} />
                                <InfoItem
                                    label="Role"
                                    value={user?.role?.name ?? "-"}
                                />
                                <InfoItem
                                    label="Date Joined"
                                    value={user?.created_at ? dayjs(user.created_at).format("DD MMM YYYY") : "-"}
                                />
                                <InfoItem
                                    label="Active Plan"
                                    value={user?.plan?.name ?? "-"}
                                />
                                <InfoItem
                                    label="Plan Expiry Date"
                                    value={user?.plan ? (user.plan.expires_at ? dayjs(user.plan.expires_at).format("DD MMM YYYY") : "Lifetime") : "-"}
                                />
                                {user?.referral_code && (
                                    <CopyableInfoItem 
                                        label="Human Outreach Link" 
                                        value={`https://app.fajiri.org/register?ref=${user.referral_code}`} 
                                    />
                                )}
                                <StatusItem
                                    label="Status"
                                    value={user?.status ?? ""}
                                    icon={
                                        <div className={cn(
                                            "h-2.5 w-2.5 rounded-full",
                                            isSuspended ? "bg-red-500" : "bg-green-500"
                                        )} />
                                    }
                                />
                                <StatusItem
                                    label="Email Verified"
                                    value={
                                        user?.email_verified_at ? "Yes" : "No"
                                    }
                                    icon={
                                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Content - Activity Tabs */}
                    <div className="bg-white rounded-3xl border border-[#EAECF0] shadow-sm overflow-hidden min-h-[600px]">
                        <Tabs
                            defaultValue="account"
                            className="w-full h-full flex flex-col"
                        >
                            <div className="px-8 pt-6 border-b border-[#EAECF0]">
                                <h4 className="font-bold text-[#101828] mb-6">
                                    Activity
                                </h4>
                                <TabsList className="h-auto bg-transparent p-0 gap-8 justify-start border-none">
                                    <TabsTrigger
                                        value="account"
                                        className="h-auto px-0 py-3 rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none font-semibold text-[#667085]"
                                    >
                                        Account
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="campaign"
                                        className="h-auto px-0 py-3 rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none font-semibold text-[#667085]"
                                    >
                                        Campaign
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="financial"
                                        className="h-auto px-0 py-3 rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none font-semibold text-[#667085]"
                                    >
                                        Financial
                                    </TabsTrigger>
                                    <TabsTrigger
                                        value="referrals"
                                        className="h-auto px-0 py-3 rounded-none bg-transparent border-b-2 border-transparent data-[state=active]:bg-transparent data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:shadow-none font-semibold text-[#667085]"
                                    >
                                        Humans Reached
                                    </TabsTrigger>
                                </TabsList>
                            </div>

                            <TabsContent
                                value="account"
                                className="flex-1 p-8 focus-visible:ring-0"
                            >
                                {isAuditsLoading ? (
                                    <div className="flex items-center justify-center h-40">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                    </div>
                                ) : audits.length > 0 ? (
                                    <div className="space-y-8 relative">
                                        <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-[#EAECF0] ml-0.5" />

                                        {audits.map((log, index) => (
                                            <div
                                                key={log.id}
                                                className="pl-8 relative group"
                                            >
                                                <div className="absolute left-[-3px] top-1.5 h-2 w-2 rounded-full bg-[#EAECF0] ring-4 ring-white" />
                                                <div className="space-y-2">
                                                    <p className="text-[#101828] font-medium leading-tight">
                                                        {log.description}
                                                    </p>
                                                    <div className="space-y-1">
                                                        <p className="text-xs font-semibold text-[#475467]">
                                                            {dayjs(log.created_at).format("DD MMM YYYY • hh:mm A")}
                                                        </p>
                                                        <p className="text-xs text-[#667085]">
                                                            Action: <span className="capitalize">{log.action.replace(/_/g, ' ')}</span>
                                                            {log.performer && ` • Performed by: ${log.performer.profile?.first_name} ${log.performer.profile?.last_name}`}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center h-64 text-[#667085]">
                                        No account activity recorded.
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent
                                value="campaign"
                                className="p-8 focus-visible:ring-0"
                            >
                                {isCampaignsLoading ? (
                                    <div className="flex items-center justify-center h-40">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                    </div>
                                ) : donatedCampaigns.length > 0 ? (
                                    <div className="space-y-6 relative">
                                        <div className="absolute left-0 top-0 bottom-0 w-[1px] bg-[#EAECF0] ml-0.5" />
                                        {donatedCampaigns.map((campaign, index) => (
                                            <div key={campaign.id} className="pl-8 relative group">
                                                <div className="absolute left-[-3px] top-1.5 h-2 w-2 rounded-full bg-primary ring-4 ring-white" />
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <p className="text-[#101828] font-bold leading-tight">
                                                            Donated to: {campaign.title}
                                                        </p>
                                                        <Badge variant="outline" className="capitalize text-[10px]">
                                                            {campaign.type}
                                                        </Badge>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <p className="text-xs font-semibold text-[#475467]">
                                                            {dayjs(campaign.created_at).format("DD MMM YYYY • hh:mm A")}
                                                        </p>
                                                        <p className="text-xs text-[#667085] line-clamp-2">
                                                            {campaign.body}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center h-64 text-[#667085]">
                                        No campaign activity recorded.
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent
                                value="financial"
                                className="p-6 sm:p-8 focus-visible:ring-0 space-y-6"
                            >
                                {/* Financial Summary KPI Cards */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {/* Wallet Balance Card */}
                                    <div className="p-5 rounded-2xl border border-[#EAECF0] bg-gradient-to-br from-[#F8FAFC] to-[#F1F5F9] relative overflow-hidden flex flex-col justify-between">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                                                    <Wallet className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-semibold text-[#667085] uppercase tracking-wider">
                                                        Wallet Balance
                                                    </p>
                                                    <Badge
                                                        variant="outline"
                                                        className={cn(
                                                            "capitalize text-[10px] mt-0.5",
                                                            user?.wallet?.status === "active"
                                                                ? "text-green-700 bg-green-50 border-green-200"
                                                                : "text-amber-700 bg-amber-50 border-amber-200"
                                                        )}
                                                    >
                                                        {user?.wallet?.status || "Active"}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-2xl font-black text-[#101828]">
                                                {walletCurrency}{" "}
                                                {Number(walletBalance).toLocaleString(undefined, {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}
                                            </p>
                                            <p className="text-xs text-[#667085] mt-1">
                                                {user?.wallet?.withdrawal_total
                                                    ? `Total Withdrawals: ${walletCurrency} ${Number(user.wallet.withdrawal_total).toLocaleString()}`
                                                    : "Available balance for transactions"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Total Donations Card */}
                                    <div className="p-5 rounded-2xl border border-[#EAECF0] bg-gradient-to-br from-[#F0FDF4] to-[#DCFCE7]/40 relative overflow-hidden flex flex-col justify-between">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-2.5">
                                                <div className="h-10 w-10 rounded-xl bg-green-100 flex items-center justify-center text-green-700">
                                                    <HeartHandshake className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <p className="text-xs font-semibold text-green-800 uppercase tracking-wider">
                                                        Total Donations
                                                    </p>
                                                    <Badge
                                                        variant="outline"
                                                        className="capitalize text-[10px] mt-0.5 text-green-700 bg-white border-green-200"
                                                    >
                                                        {userDonations.length} {userDonations.length === 1 ? "Donation" : "Donations"}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <p className="text-2xl font-black text-[#101828]">
                                                {walletCurrency}{" "}
                                                {Number(totalDonationsAmount).toLocaleString(undefined, {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}
                                            </p>
                                            <p className="text-xs text-green-700 mt-1 font-medium">
                                                {userDonations.length > 0
                                                    ? `Lifetime contributions across campaigns & needs`
                                                    : "No donations made yet"}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Sub-tab Navigation */}
                                <div className="flex items-center gap-2 border-b border-[#EAECF0] pb-3">
                                    <button
                                        type="button"
                                        onClick={() => setFinancialSubTab("wallet")}
                                        className={cn(
                                            "px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2",
                                            financialSubTab === "wallet"
                                                ? "bg-[#0E3B5D] text-white shadow-sm"
                                                : "text-[#667085] hover:bg-gray-100 hover:text-[#101828]"
                                        )}
                                    >
                                        <History className="h-4 w-4" />
                                        Wallet Transactions
                                        <span
                                            className={cn(
                                                "text-xs px-2 py-0.5 rounded-full font-bold",
                                                financialSubTab === "wallet"
                                                    ? "bg-white/20 text-white"
                                                    : "bg-[#EAECF0] text-[#475467]"
                                            )}
                                        >
                                            {transactionsTotal}
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setFinancialSubTab("donations")}
                                        className={cn(
                                            "px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2",
                                            financialSubTab === "donations"
                                                ? "bg-[#0E3B5D] text-white shadow-sm"
                                                : "text-[#667085] hover:bg-gray-100 hover:text-[#101828]"
                                        )}
                                    >
                                        <HeartHandshake className="h-4 w-4" />
                                        Donations
                                        <span
                                            className={cn(
                                                "text-xs px-2 py-0.5 rounded-full font-bold",
                                                financialSubTab === "donations"
                                                    ? "bg-white/20 text-white"
                                                    : "bg-[#EAECF0] text-[#475467]"
                                            )}
                                        >
                                            {userDonations.length}
                                        </span>
                                    </button>
                                </div>

                                {/* Sub-tab Content: Wallet Transactions */}
                                {financialSubTab === "wallet" && (
                                    <div>
                                        {isTransactionsLoading ? (
                                            <div className="flex items-center justify-center h-40">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                            </div>
                                        ) : transactions.length > 0 ? (
                                            <div className="space-y-4">
                                                {transactions.map((tx) => {
                                                    const isPositive =
                                                        tx.type === "credit" ||
                                                        tx.type === "deposit";
                                                    return (
                                                        <div
                                                            key={tx.id}
                                                            className="flex items-center justify-between p-4 border border-[#EAECF0] rounded-2xl bg-white hover:bg-gray-50/70 transition-colors"
                                                        >
                                                            <div className="flex items-center gap-4 min-w-0">
                                                                <div
                                                                    className={cn(
                                                                        "h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0",
                                                                        isPositive
                                                                            ? "bg-green-50 text-green-600"
                                                                            : "bg-red-50 text-red-600"
                                                                    )}
                                                                >
                                                                    {isPositive ? (
                                                                        <ArrowDownLeft className="h-5 w-5" />
                                                                    ) : (
                                                                        <ArrowUpRight className="h-5 w-5" />
                                                                    )}
                                                                </div>
                                                                <div className="space-y-1 min-w-0">
                                                                    <p className="text-sm font-bold text-[#101828] truncate">
                                                                        {tx.description || "Wallet Transaction"}
                                                                    </p>
                                                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                                                                        <span>
                                                                            {dayjs(tx.created_at).format(
                                                                                "DD MMM YYYY • hh:mm A"
                                                                            )}
                                                                        </span>
                                                                        {tx.reference && (
                                                                            <>
                                                                                <span>•</span>
                                                                                <span className="font-mono truncate max-w-[150px]">
                                                                                    Ref: {tx.reference}
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="text-right space-y-1 flex-shrink-0 ml-4">
                                                                <p
                                                                    className={cn(
                                                                        "text-sm font-bold",
                                                                        isPositive
                                                                            ? "text-green-600"
                                                                            : "text-red-600"
                                                                    )}
                                                                >
                                                                    {isPositive ? "+" : "-"}
                                                                    {tx.currency || walletCurrency}{" "}
                                                                    {Number(tx.amount).toLocaleString(undefined, {
                                                                        minimumFractionDigits: 2,
                                                                        maximumFractionDigits: 2,
                                                                    })}
                                                                </p>
                                                                <Badge
                                                                    variant="outline"
                                                                    className={cn(
                                                                        "capitalize text-[10px]",
                                                                        tx.status === "completed" ||
                                                                            tx.status === "success"
                                                                            ? "text-green-600 border-green-200 bg-green-50"
                                                                            : tx.status === "pending"
                                                                              ? "text-amber-600 border-amber-200 bg-amber-50"
                                                                              : "text-red-600 border-red-200 bg-red-50"
                                                                    )}
                                                                >
                                                                    {tx.status}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                                {transactionsLastPage > 1 && (
                                                    <div className="flex items-center justify-between pt-2">
                                                        <p className="text-sm text-[#667085]">
                                                            Page {transactionsPage} of {transactionsLastPage} ·{" "}
                                                            {transactionsTotal} transactions
                                                        </p>
                                                        <div className="flex items-center gap-2">
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                disabled={transactionsPage <= 1 || isTransactionsFetching}
                                                                onClick={() => setTransactionsPage((p) => Math.max(1, p - 1))}
                                                            >
                                                                <ChevronLeft className="h-4 w-4" />
                                                                Previous
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                disabled={
                                                                    transactionsPage >= transactionsLastPage ||
                                                                    isTransactionsFetching
                                                                }
                                                                onClick={() =>
                                                                    setTransactionsPage((p) => Math.min(transactionsLastPage, p + 1))
                                                                }
                                                            >
                                                                Next
                                                                <ChevronRight className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-48 text-center">
                                                <History className="h-10 w-10 text-[#98A2B3] mb-3 opacity-50" />
                                                <h5 className="text-[#101828] font-medium mb-1">
                                                    No Wallet Transactions
                                                </h5>
                                                <p className="text-xs text-[#667085]">
                                                    No financial activity or transfers recorded for this wallet.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Sub-tab Content: Donations */}
                                {financialSubTab === "donations" && (
                                    <div>
                                        {isUserDonationsLoading ? (
                                            <div className="flex items-center justify-center h-40">
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                            </div>
                                        ) : userDonations.length > 0 ? (
                                            <div className="space-y-4">
                                                {userDonations.map((donation) => {
                                                    const targetTitle =
                                                        donation.donatable?.title ||
                                                        donation.donatable?.name ||
                                                        "Campaign / Need";

                                                    return (
                                                        <div
                                                            key={donation.id}
                                                            className="flex items-center justify-between p-4 border border-[#EAECF0] rounded-2xl bg-white hover:bg-gray-50/70 transition-colors"
                                                        >
                                                            <div className="flex items-center gap-4 min-w-0">
                                                                <div className="h-10 w-10 rounded-xl bg-blue-50 text-[#0E3B5D] flex items-center justify-center flex-shrink-0">
                                                                    <HeartHandshake className="h-5 w-5" />
                                                                </div>
                                                                <div className="space-y-1 min-w-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <p className="text-sm font-bold text-[#101828] truncate">
                                                                            {targetTitle}
                                                                        </p>
                                                                        {donation.medium && (
                                                                            <Badge
                                                                                variant="outline"
                                                                                className="capitalize text-[10px] hidden sm:inline-flex"
                                                                            >
                                                                                {donation.medium}
                                                                            </Badge>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                                                                        <span>
                                                                            {dayjs(donation.created_at).format(
                                                                                "DD MMM YYYY • hh:mm A"
                                                                            )}
                                                                        </span>
                                                                        {donation.reference && (
                                                                            <>
                                                                                <span>•</span>
                                                                                <span className="font-mono truncate max-w-[150px]">
                                                                                    Ref: {donation.reference}
                                                                                </span>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div className="text-right space-y-1 flex-shrink-0 ml-4">
                                                                <p className="text-sm font-bold text-[#0E3B5D]">
                                                                    {donation.currency || walletCurrency}{" "}
                                                                    {Number(donation.amount).toLocaleString(
                                                                        undefined,
                                                                        {
                                                                            minimumFractionDigits: 2,
                                                                            maximumFractionDigits: 2,
                                                                        }
                                                                    )}
                                                                </p>
                                                                <Badge
                                                                    variant="outline"
                                                                    className={cn(
                                                                        "capitalize text-[10px]",
                                                                        donation.status === "completed" ||
                                                                            donation.status === "success"
                                                                            ? "text-green-600 border-green-200 bg-green-50"
                                                                            : donation.status === "pending"
                                                                              ? "text-amber-600 border-amber-200 bg-amber-50"
                                                                              : "text-red-600 border-red-200 bg-red-50"
                                                                    )}
                                                                >
                                                                    {donation.status}
                                                                </Badge>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-48 text-center">
                                                <HeartHandshake className="h-10 w-10 text-[#98A2B3] mb-3 opacity-50" />
                                                <h5 className="text-[#101828] font-medium mb-1">
                                                    No Donations Made
                                                </h5>
                                                <p className="text-xs text-[#667085]">
                                                    This user hasn't made any campaign or need donations yet.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </TabsContent>

                            <TabsContent
                                value="referrals"
                                className="flex-1 p-8 focus-visible:ring-0"
                            >
                                {isReferralsLoading ? (
                                    <div className="flex items-center justify-center h-40">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                    </div>
                                ) : referrals.length > 0 ? (
                                    <div className="space-y-4">
                                        {referrals.map((referral: any) => (
                                            <div
                                                key={referral.id}
                                                className="flex items-start gap-4 p-4 rounded-xl border border-[#EAECF0] hover:bg-[#F9FAFB] transition-colors"
                                            >
                                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                    <User className="h-5 w-5 text-primary" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-sm font-medium text-[#101828]">
                                                        {referral.profile?.first_name} {referral.profile?.last_name}
                                                    </p>
                                                    <p className="text-xs text-[#667085] truncate">
                                                        {referral.email}
                                                    </p>
                                                </div>
                                                <div className="text-right whitespace-nowrap">
                                                    <span className="text-xs font-medium text-[#667085]">
                                                        {dayjs(referral.created_at).format("DD MMM YYYY")}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center h-40 text-center">
                                        <User className="h-12 w-12 text-[#98A2B3] mb-4 opacity-50" />
                                        <h5 className="text-[#101828] font-medium mb-1">
                                            No Humans Reached
                                        </h5>
                                        <p className="text-sm text-[#667085]">
                                            No referrals recorded.
                                        </p>
                                    </div>
                                )}
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
            </div>

            <Dialog
                open={isSuspendModalOpen}
                onOpenChange={setIsSuspendModalOpen}
            >
                <DialogContent className="rounded-3xl max-w-md p-8">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold text-[#101828]">
                            {statusActionLabel}
                        </DialogTitle>
                        <DialogDescription className="text-[#475467] pt-2">
                            {isDeactivated
                                ? `Are you sure you want to reactivate ${user?.profile?.first_name || "this user"}? They will regain access to the platform.`
                                : isSuspended
                                  ? `Are you sure you want to unsuspend ${user?.profile?.first_name || "this user"}? They will regain access to the platform.`
                                  : `Are you sure you want to suspend ${user?.profile?.first_name || "this user"}? They will lose access to the platform until unsuspended.`}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-8 gap-3 sm:gap-0">
                        <Button
                            variant="outline"
                            onClick={() => setIsSuspendModalOpen(false)}
                            disabled={isSubmitting}
                            className="flex-1 rounded-xl h-11 border-[#EAECF0] text-[#344054] font-semibold"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="default"
                            className={cn(
                                "flex-1 rounded-xl h-11 font-semibold text-white",
                                isDeactivated || isSuspended
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-red-600 hover:bg-red-700"
                            )}
                            onClick={handleConfirm}
                            disabled={isSubmitting}
                        >
                            {isSubmitting
                                ? "Processing..."
                                : isDeactivated
                                  ? "Reactivate"
                                  : isSuspended
                                    ? "Unsuspend"
                                    : "Suspend"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </DashboardLayout>
    );
}

function InfoItem({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-[#667085]">{label}:</span>
            <span className="font-bold text-[#101828] text-right">{value}</span>
        </div>
    );
}

function StatusItem({
    label,
    value,
    icon,
}: {
    label: string;
    value: string;
    icon: React.ReactNode;
}) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-[#667085]">{label}:</span>
            <div className="flex items-center gap-2">
                {icon}
                <span className="font-bold text-[#101828]">{value}</span>
            </div>
        </div>
    );
}

function CopyableInfoItem({ label, value }: { label: string; value: string }) {
    const handleCopy = () => {
        navigator.clipboard.writeText(value);
        toast.success("Copied to clipboard");
    };

    return (
        <div className="flex items-center justify-between text-sm">
            <span className="text-[#667085]">{label}:</span>
            <div className="flex items-center gap-2">
                <span className="font-bold text-[#101828] text-right truncate max-w-[200px]" title={value}>
                    {value}
                </span>
                <button
                    onClick={handleCopy}
                    className="p-1 hover:bg-gray-100 rounded text-gray-500 transition-colors"
                    title="Copy to clipboard"
                >
                    <Copy className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
