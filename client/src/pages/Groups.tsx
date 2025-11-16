import Navbar from "@/components/Navbar";
import GroupCard from "@/components/GroupCard";
import ExportButton from "@/components/ExportButton";
import { Button } from "@/components/ui/button";
import { Plus, Share2 } from "lucide-react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Group } from "@shared/schema";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SocialShareDialog } from "@/components/SocialShareDialog";
import { useState } from "react";

export default function Groups() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { data: groups = [], isLoading } = useQuery<Group[]>({
    queryKey: ["/api/groups"],
  });

  const filteredGroups = groups.filter((group) => {
    const matchesSearch = group.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || group.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold font-accent" data-testid="text-groups-title">
              My Groups
            </h1>
            <p className="text-muted-foreground mt-1">
              Manage all your pardna groups
            </p>
          </div>
          <div className="flex items-center gap-2">
            <SocialShareDialog
              trigger={
                <Button variant="outline" className="gap-2" data-testid="button-share-pardna">
                  <Share2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Share</span>
                </Button>
              }
              title="Check out Pardna!"
              message="I'm using Pardna to manage my pardna groups. It's a great way to save money together! Join me!"
              url={window.location.origin}
            />
            {groups.length > 0 && (
              <ExportButton
                type="groups"
                groups={groups}
              />
            )}
            <Button
              className="gap-2"
              onClick={() => setLocation("/create-group")}
              data-testid="button-create-new-group"
            >
              <Plus className="h-4 w-4" />
              Create New Group
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Search groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-groups"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48" data-testid="select-status-filter">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Groups</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Loading groups...
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="text-center py-12 space-y-4">
            <p className="text-muted-foreground" data-testid="text-no-groups">
              {searchQuery || statusFilter !== "all" 
                ? "No groups match your filters" 
                : "You haven't created any groups yet"}
            </p>
            {!searchQuery && statusFilter === "all" && (
              <Button
                onClick={() => setLocation("/create-group")}
                className="gap-2"
                data-testid="button-create-first-group"
              >
                <Plus className="h-4 w-4" />
                Create Your First Group
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="text-sm text-muted-foreground" data-testid="text-group-count">
              Showing {filteredGroups.length} of {groups.length} groups
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredGroups.map((group) => (
                <GroupCard
                  key={group.id}
                  id={group.id.toString()}
                  name={group.name}
                  memberCount={group.totalMembers}
                  contributionAmount={parseFloat(group.handAmount)}
                  nextPayoutDate="TBD"
                  paymentProgress={0}
                  currentCycle={1}
                  totalCycles={group.totalMembers}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
