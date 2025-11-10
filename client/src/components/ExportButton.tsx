import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Download, FileSpreadsheet, FileText, Users, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Group, GroupMember, Payment } from "@shared/schema";
import {
  exportGroupMembersCSV,
  exportPayoutScheduleCSV,
  exportGroupSummaryCSV,
  exportPaymentHistoryCSV,
  exportAllGroupsCSV,
} from "@/lib/exportUtils";

interface ExportButtonProps {
  type: "group" | "groups" | "payments";
  group?: Group;
  members?: GroupMember[];
  payments?: Payment[];
  groups?: Group[];
}

export default function ExportButton({ type, group, members, payments, groups }: ExportButtonProps) {
  const { toast } = useToast();

  const handleExport = (exportType: string) => {
    try {
      switch (exportType) {
        case "members":
          if (group && members) {
            exportGroupMembersCSV(group, members);
            toast({
              title: "Export successful",
              description: "Member roster has been downloaded",
            });
          }
          break;
        case "schedule":
          if (group && members) {
            exportPayoutScheduleCSV(group, members);
            toast({
              title: "Export successful",
              description: "Payout schedule has been downloaded",
            });
          }
          break;
        case "summary":
          if (group && members) {
            exportGroupSummaryCSV(group, members);
            toast({
              title: "Export successful",
              description: "Group summary has been downloaded",
            });
          }
          break;
        case "payments":
          if (payments) {
            exportPaymentHistoryCSV(payments, group?.name || "all_groups");
            toast({
              title: "Export successful",
              description: "Payment history has been downloaded",
            });
          }
          break;
        case "all-groups":
          if (groups) {
            exportAllGroupsCSV(groups);
            toast({
              title: "Export successful",
              description: "All groups list has been downloaded",
            });
          }
          break;
        default:
          break;
      }
    } catch (error) {
      toast({
        title: "Export failed",
        description: "There was an error exporting the data",
        variant: "destructive",
      });
    }
  };

  if (type === "group" && group && members) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2" data-testid="button-export">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Export Options</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => handleExport("summary")}
            data-testid="menu-export-summary"
          >
            <FileText className="mr-2 h-4 w-4" />
            Group Summary
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleExport("members")}
            data-testid="menu-export-members"
          >
            <Users className="mr-2 h-4 w-4" />
            Member Roster
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleExport("schedule")}
            data-testid="menu-export-schedule"
          >
            <Calendar className="mr-2 h-4 w-4" />
            Payout Schedule
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (type === "groups" && groups) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => handleExport("all-groups")}
        data-testid="button-export-groups"
      >
        <Download className="h-4 w-4" />
        Export All
      </Button>
    );
  }

  if (type === "payments" && payments) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-2"
        onClick={() => handleExport("payments")}
        data-testid="button-export-payments"
      >
        <Download className="h-4 w-4" />
        Export History
      </Button>
    );
  }

  return null;
}
