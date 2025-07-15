import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Sidebar } from "@/components/layout/sidebar";
import { DataTable } from "@/components/shared/data-table";
import { StatsCard } from "@/components/shared/stats-card";
import { AddEditModal } from "@/components/modals/add-edit-modal";
import { ImportModal } from "@/components/modals/import-modal";
import { DeleteModal } from "@/components/modals/delete-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { getAuthState } from "@/lib/auth";
import { apiRequest } from "@/lib/queryClient";
import { useIsMobile } from "@/hooks/use-mobile";
import { HOSPITALS, CLAIM_STATUSES, STATES, BRANCHES } from "@/lib/constants";
import { 
  Plus, 
  Upload, 
  Download, 
  Search,
  RotateCcw,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle
} from "lucide-react";

export default function Hospicase() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const { user } = getAuthState();

  // Advanced Filters
  const [filters, setFilters] = useState({
    search: "",
    claimId: "",
    patientName: "",
    clientId: "",
    loanId: "",
    insurerName: "",
    state: "all",
    branch: "all",
    hospital: "all",
    treatment: "",
    claimStatus: "all",
    admissionDateFrom: "",
    admissionDateTo: "",
    dischargeDateFrom: "",
    dischargeDateTo: "",
    claimAmountFrom: "",
    claimAmountTo: "",
    settlementStatus: "all",
    bucket: "all",
    days: ""
  });

  // Modals
  const [addEditModal, setAddEditModal] = useState<{
    open: boolean;
    mode: "add" | "edit";
    data?: any;
  }>({ open: false, mode: "add" });
  
  const [importModal, setImportModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState<{
    open: boolean;
    data?: any;
  }>({ open: false });

  // Queries
  const { data: claims = [], isLoading } = useQuery({
    queryKey: ["/api/hospicase", filters],
    queryFn: async () => {
      const searchParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== "all") searchParams.append(key, value);
      });
      const response = await fetch(`/api/hospicase?${searchParams}`, {
        headers: {
          'Authorization': `Bearer ${getAuthState().token}`
        }
      });
      if (!response.ok) throw new Error("Failed to fetch claims");
      return response.json();
    },
  });

  const { data: stats } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/hospicase", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hospicase"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Hospicase claim created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const response = await apiRequest("PUT", `/api/hospicase/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hospicase"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Hospicase claim updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/hospicase/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hospicase"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Success",
        description: "Hospicase claim deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Handlers
  const handleAddEdit = (data: any) => {
    if (addEditModal.mode === "add") {
      createMutation.mutate(data);
    } else {
      updateMutation.mutate({ id: addEditModal.data.id, data });
    }
    setAddEditModal({ open: false, mode: "add" });
  };

  const handleDelete = () => {
    deleteMutation.mutate(deleteModal.data.id);
    setDeleteModal({ open: false });
  };

  const handleImport = async (file: File, options: any) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("options", JSON.stringify(options));

    try {
      const response = await apiRequest("POST", "/api/hospicase/import", formData);
      const result = await response.json();
      
      queryClient.invalidateQueries({ queryKey: ["/api/hospicase"] });
      
      toast({
        title: "Import Successful",
        description: `Imported ${result.successCount} records successfully`,
      });
    } catch (error) {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleExport = async () => {
    try {
      const searchParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) searchParams.append(key, value);
      });
      
      const response = await fetch(`/api/hospicase/export?${searchParams}`);
      if (!response.ok) throw new Error("Export failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hospicase-claims-${new Date().toISOString().split('T')[0]}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Export Successful",
        description: "Hospicase claims exported successfully",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data",
        variant: "destructive",
      });
    }
  };

  const handleTemplateDownload = async () => {
    try {
      const response = await fetch('/api/hospicase/template', {
        headers: {
          'Authorization': `Bearer ${getAuthState().token}`
        }
      });
      
      if (!response.ok) throw new Error("Template download failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hospicase-template.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Template Downloaded",
        description: "Hospicase template downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download template",
        variant: "destructive",
      });
    }
  };

  const resetFilters = () => {
    setFilters({
      search: "",
      claimId: "",
      patientName: "",
      clientId: "",
      loanId: "",
      insurerName: "",
      state: "all",
      branch: "all",
      hospital: "all",
      treatment: "",
      claimStatus: "all",
      admissionDateFrom: "",
      admissionDateTo: "",
      dischargeDateFrom: "",
      dischargeDateTo: "",
      claimAmountFrom: "",
      claimAmountTo: "",
      settlementStatus: "all",
      bucket: "all",
      days: ""
    });
  };

  // Table columns
  const columns = [
    { key: "claimId", label: "Claim ID" },
    { key: "patientName", label: "Patient Name" },
    { key: "hospital", label: "Hospital" },
    { key: "treatment", label: "Treatment" },
    { 
      key: "claimAmount", 
      label: "Claim Amount",
      render: (value: number) => `$${value?.toLocaleString()}`
    },
    { key: "status", label: "Status" },
    { 
      key: "admissionDate", 
      label: "Admission Date",
      render: (value: string) => new Date(value).toLocaleDateString()
    },
    { 
      key: "dischargeDate", 
      label: "Discharge Date",
      render: (value: string) => value ? new Date(value).toLocaleDateString() : "N/A"
    },
  ];

  const isAdmin = user?.role === "admin";
  const hospicaseStats = stats?.hospicase || {};

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className={`${isMobile ? "" : "ml-80"} p-6`}>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Hospicase Claims</h1>
            <p className="text-gray-600 mt-1">Track and manage hospital insurance claims</p>
          </div>
          <div className="flex gap-2">
            {isAdmin && (
              <>
                <Button
                  variant="outline"
                  onClick={handleTemplateDownload}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download Template
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setImportModal(true)}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Import
                </Button>
                <Button
                  variant="outline"
                  onClick={handleExport}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </Button>
              </>
            )}
            {isAdmin && (
              <Button
                onClick={() => setAddEditModal({ open: true, mode: "add" })}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Claim
              </Button>
            )}
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <StatsCard
            title="Total Cases"
            value={hospicaseStats.total || 0}
            icon={ClipboardList}
            iconColor="text-blue-600"
          />
          <StatsCard
            title="Pending Claims"
            value={hospicaseStats.pending || 0}
            icon={Clock}
            iconColor="text-yellow-600"
          />
          <StatsCard
            title="Approved Claims"
            value={hospicaseStats.approved || 0}
            icon={CheckCircle2}
            iconColor="text-blue-600"
          />
          <StatsCard
            title="Settled Claims"
            value={hospicaseStats.settled || 0}
            icon={CheckCircle2}
            iconColor="text-green-600"
          />
        </div>

        {/* Advanced Search and Filters */}
        <div className="advanced-search mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Search & Filter Claims</h2>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => setAdvancedSearchOpen(!advancedSearchOpen)}
                  className="flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  {advancedSearchOpen ? 'Hide' : 'Show'} Advanced Search
                </Button>
                <Button variant="outline" onClick={resetFilters}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset All
                </Button>
              </div>
            </div>

            {/* Quick Search */}
            <div className="mb-6">
              <Label htmlFor="search">Quick Search</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  id="search"
                  placeholder="Search by patient name, claim ID, hospital, or any keyword..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Detailed Filters - Collapsible */}
            {advancedSearchOpen && (
              <div className="border-t pt-6">
                <h3 className="text-md font-medium text-gray-800 mb-4">Advanced Search Options</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {/* Claim Information */}
              <div>
                <Label htmlFor="claimId">Claim ID</Label>
                <Input
                  id="claimId"
                  placeholder="Enter claim ID"
                  value={filters.claimId}
                  onChange={(e) => setFilters(prev => ({ ...prev, claimId: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="patientName">Patient Name</Label>
                <Input
                  id="patientName"
                  placeholder="Enter patient name"
                  value={filters.patientName}
                  onChange={(e) => setFilters(prev => ({ ...prev, patientName: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="clientId">Client ID</Label>
                <Input
                  id="clientId"
                  placeholder="Enter client ID"
                  value={filters.clientId}
                  onChange={(e) => setFilters(prev => ({ ...prev, clientId: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="loanId">Loan ID</Label>
                <Input
                  id="loanId"
                  placeholder="Enter loan ID"
                  value={filters.loanId}
                  onChange={(e) => setFilters(prev => ({ ...prev, loanId: e.target.value }))}
                />
              </div>

              {/* Location Filters */}
              <div>
                <Label htmlFor="state">State</Label>
                <Select value={filters.state} onValueChange={(value) => setFilters(prev => ({ ...prev, state: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All States" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All States</SelectItem>
                    {STATES.map((state) => (
                      <SelectItem key={state.value} value={state.value}>
                        {state.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="branch">Branch</Label>
                <Select value={filters.branch} onValueChange={(value) => setFilters(prev => ({ ...prev, branch: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Branches" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Branches</SelectItem>
                    {BRANCHES
                      .filter(branch => filters.state === "all" || branch.state === filters.state)
                      .map((branch) => (
                        <SelectItem key={branch.value} value={branch.value}>
                          {branch.label}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="hospital">Hospital</Label>
                <Select value={filters.hospital} onValueChange={(value) => setFilters(prev => ({ ...prev, hospital: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Hospitals" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Hospitals</SelectItem>
                    {HOSPITALS.map((hospital) => (
                      <SelectItem key={hospital.value} value={hospital.value}>
                        {hospital.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="treatment">Treatment</Label>
                <Input
                  id="treatment"
                  placeholder="Enter treatment type"
                  value={filters.treatment}
                  onChange={(e) => setFilters(prev => ({ ...prev, treatment: e.target.value }))}
                />
              </div>

              {/* Status Filters */}
              <div>
                <Label htmlFor="claimStatus">Claim Status</Label>
                <Select value={filters.claimStatus} onValueChange={(value) => setFilters(prev => ({ ...prev, claimStatus: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="settled">Settled</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="settlementStatus">Settlement Status</Label>
                <Select value={filters.settlementStatus} onValueChange={(value) => setFilters(prev => ({ ...prev, settlementStatus: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Settlement Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Settlement Status</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="bucket">Bucket</Label>
                <Select value={filters.bucket} onValueChange={(value) => setFilters(prev => ({ ...prev, bucket: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Buckets" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Buckets</SelectItem>
                    <SelectItem value="0-30">0-30 days</SelectItem>
                    <SelectItem value="31-60">31-60 days</SelectItem>
                    <SelectItem value="61-90">61-90 days</SelectItem>
                    <SelectItem value="90+">90+ days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="days">Days</Label>
                <Input
                  id="days"
                  type="number"
                  placeholder="Enter number of days"
                  value={filters.days}
                  onChange={(e) => setFilters(prev => ({ ...prev, days: e.target.value }))}
                />
              </div>

              {/* Amount Filters */}
              <div>
                <Label htmlFor="claimAmountFrom">Claim Amount From</Label>
                <Input
                  id="claimAmountFrom"
                  type="number"
                  placeholder="Min amount"
                  value={filters.claimAmountFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, claimAmountFrom: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="claimAmountTo">Claim Amount To</Label>
                <Input
                  id="claimAmountTo"
                  type="number"
                  placeholder="Max amount"
                  value={filters.claimAmountTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, claimAmountTo: e.target.value }))}
                />
              </div>

              {/* Date Filters */}
              <div>
                <Label htmlFor="admissionDateFrom">Admission Date From</Label>
                <Input
                  id="admissionDateFrom"
                  type="date"
                  value={filters.admissionDateFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, admissionDateFrom: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="admissionDateTo">Admission Date To</Label>
                <Input
                  id="admissionDateTo"
                  type="date"
                  value={filters.admissionDateTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, admissionDateTo: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="dischargeDateFrom">Discharge Date From</Label>
                <Input
                  id="dischargeDateFrom"
                  type="date"
                  value={filters.dischargeDateFrom}
                  onChange={(e) => setFilters(prev => ({ ...prev, dischargeDateFrom: e.target.value }))}
                />
              </div>

              <div>
                <Label htmlFor="dischargeDateTo">Discharge Date To</Label>
                <Input
                  id="dischargeDateTo"
                  type="date"
                  value={filters.dischargeDateTo}
                  onChange={(e) => setFilters(prev => ({ ...prev, dischargeDateTo: e.target.value }))}
                />
              </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Data Table */}
        <DataTable
          data={claims}
          columns={columns}
          onView={(row) => {
            // TODO: Implement view modal
            console.log("View", row);
          }}
          onEdit={isAdmin ? (row) => setAddEditModal({ open: true, mode: "edit", data: row }) : undefined}
          onDelete={isAdmin ? (row) => setDeleteModal({ open: true, data: row }) : undefined}
          isLoading={isLoading}
          canEdit={isAdmin}
          canDelete={isAdmin}
        />

        {/* Modals */}
        <AddEditModal
          isOpen={addEditModal.open}
          onClose={() => setAddEditModal({ open: false, mode: "add" })}
          onSave={handleAddEdit}
          data={addEditModal.data}
          type="hospicase"
          mode={addEditModal.mode}
        />

        <ImportModal
          isOpen={importModal}
          onClose={() => setImportModal(false)}
          onImport={handleImport}
          type="hospicase"
        />

        <DeleteModal
          isOpen={deleteModal.open}
          onClose={() => setDeleteModal({ open: false })}
          onConfirm={handleDelete}
          title="Are you sure you want to delete this claim?"
          description="This action cannot be undone. The claim will be permanently deleted from the system."
          isLoading={deleteMutation.isPending}
        />
      </div>
    </div>
  );
}
