import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { STATES, BRANCHES, HOSPITALS, POLICY_STATUSES, CLAIM_STATUSES } from "@/lib/constants";

interface AddEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  data?: any;
  type: "life-insurance" | "hospicase" | "user";
  mode: "add" | "edit";
}

export function AddEditModal({ 
  isOpen, 
  onClose, 
  onSave, 
  data, 
  type, 
  mode 
}: AddEditModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    // Common fields
    clientName: "",
    clientEmail: "",
    phone: "",
    address: "",
    status: "",
    
    // Life insurance specific
    policyAmount: "",
    premium: "",
    state: "",
    branch: "",
    
    // Hospicase specific
    patientName: "",
    patientEmail: "",
    hospital: "",
    treatment: "",
    claimAmount: "",
    admissionDate: "",
    dischargeDate: "",
    
    // User specific
    name: "",
    email: "",
    password: "",
    role: "",
    isActive: true,
  });

  useEffect(() => {
    if (data) {
      setFormData({
        clientName: data.clientName || data.patientName || "",
        clientEmail: data.clientEmail || data.patientEmail || "",
        phone: data.phone || "",
        address: data.address || "",
        status: data.status || "",
        policyAmount: data.policyAmount || "",
        premium: data.premium || "",
        state: data.state || "",
        branch: data.branch || "",
        patientName: data.patientName || "",
        patientEmail: data.patientEmail || "",
        hospital: data.hospital || "",
        treatment: data.treatment || "",
        claimAmount: data.claimAmount || "",
        admissionDate: data.admissionDate ? new Date(data.admissionDate).toISOString().split('T')[0] : "",
        dischargeDate: data.dischargeDate ? new Date(data.dischargeDate).toISOString().split('T')[0] : "",
        name: data.name || "",
        email: data.email || "",
        password: "",
        role: data.role || "",
        isActive: data.isActive ?? true,
      });
    } else {
      setFormData({
        clientName: "",
        clientEmail: "",
        phone: "",
        address: "",
        status: "",
        policyAmount: "",
        premium: "",
        state: "",
        branch: "",
        patientName: "",
        patientEmail: "",
        hospital: "",
        treatment: "",
        claimAmount: "",
        admissionDate: "",
        dischargeDate: "",
        name: "",
        email: "",
        password: "",
        role: "",
        isActive: true,
      });
    }
  }, [data, isOpen]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    const requiredFields = type === "life-insurance" 
      ? ["clientName"]
      : type === "hospicase" 
      ? ["patientName", "hospital", "treatment", "claimAmount", "status", "admissionDate"]
      : ["name", "email", "role"];
    
    // For user creation, password is required only in add mode
    if (type === "user" && mode === "add") {
      requiredFields.push("password");
    }
    
    const missingFields = requiredFields.filter(field => !formData[field as keyof typeof formData]);
    
    if (missingFields.length > 0) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Prepare data for submission
    const submitData = type === "life-insurance" 
      ? {
          srNo: formData.srNo ? parseInt(formData.srNo) : null,
          docReceivedDate: formData.docReceivedDate || null,
          insurerName: formData.insurerName || null,
          recoNonReco: formData.recoNonReco || null,
          state: formData.state || null,
          branch: formData.branch || null,
          clientId: formData.clientId || null,
          loanId: formData.loanId || null,
          clientName: formData.clientName,
          husbandName: formData.husbandName || null,
          age: formData.age ? parseInt(formData.age) : null,
          loanAmount: formData.loanAmount ? parseFloat(formData.loanAmount) : null,
          claimAmount: formData.claimAmount ? parseFloat(formData.claimAmount) : null,
          beneficiaryName: formData.beneficiaryName || null,
          bankName: formData.bankName || null,
          bankAccountNo: formData.bankAccountNo || null,
          ifscCode: formData.ifscCode || null,
          claimStatus: formData.claimStatus || "pending",
          remark1: formData.remark1 || null,
          remark2: formData.remark2 || null,
          remark3: formData.remark3 || null,
          loanStatus: formData.loanStatus || null,
        }
      : type === "hospicase" 
      ? {
          patientName: formData.patientName,
          patientEmail: formData.patientEmail,
          hospital: formData.hospital,
          treatment: formData.treatment,
          claimAmount: formData.claimAmount,
          status: formData.status,
          admissionDate: formData.admissionDate,
          dischargeDate: formData.dischargeDate || null,
        }
      : {
          name: formData.name,
          email: formData.email,
          role: formData.role,
          isActive: formData.isActive,
          ...(formData.password && { password: formData.password }),
        };

    onSave(submitData);
  };

  const title = mode === "add" 
    ? `Add New ${type === "life-insurance" ? "Life Insurance Policy" : type === "hospicase" ? "Hospicase Claim" : "User"}`
    : `Edit ${type === "life-insurance" ? "Policy" : type === "hospicase" ? "Claim" : "User"} ${data?.policyId || data?.claimId || data?.name}`;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {type === "user" ? (
              <>
                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="password">{mode === "add" ? "Password *" : "New Password (leave blank to keep current)"}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    required={mode === "add"}
                  />
                </div>
                <div>
                  <Label htmlFor="role">Role *</Label>
                  <Select value={formData.role} onValueChange={(value) => handleInputChange("role", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="viewer">Viewer</SelectItem>
                      <SelectItem value="auditor">Auditor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="isActive">Status *</Label>
                  <Select value={formData.isActive ? "active" : "inactive"} onValueChange={(value) => handleInputChange("isActive", value === "active")}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : type === "life-insurance" ? (
              <>
                <div>
                  <Label htmlFor="srNo">Sr. No</Label>
                  <Input
                    id="srNo"
                    type="number"
                    value={formData.srNo}
                    onChange={(e) => handleInputChange("srNo", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="docReceivedDate">Document Received Date</Label>
                  <Input
                    id="docReceivedDate"
                    type="date"
                    value={formData.docReceivedDate}
                    onChange={(e) => handleInputChange("docReceivedDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="insurerName">Insurer Name</Label>
                  <Input
                    id="insurerName"
                    value={formData.insurerName}
                    onChange={(e) => handleInputChange("insurerName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="recoNonReco">Reco/Non Reco</Label>
                  <Select value={formData.recoNonReco} onValueChange={(value) => handleInputChange("recoNonReco", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Reco">Reco</SelectItem>
                      <SelectItem value="Non Reco">Non Reco</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={formData.state}
                    onChange={(e) => handleInputChange("state", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="branch">Branch</Label>
                  <Input
                    id="branch"
                    value={formData.branch}
                    onChange={(e) => handleInputChange("branch", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="clientId">Client ID</Label>
                  <Input
                    id="clientId"
                    value={formData.clientId}
                    onChange={(e) => handleInputChange("clientId", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanId">Loan ID</Label>
                  <Input
                    id="loanId"
                    value={formData.loanId}
                    onChange={(e) => handleInputChange("loanId", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="clientName">Client Name *</Label>
                  <Input
                    id="clientName"
                    value={formData.clientName}
                    onChange={(e) => handleInputChange("clientName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="husbandName">Husband Name</Label>
                  <Input
                    id="husbandName"
                    value={formData.husbandName}
                    onChange={(e) => handleInputChange("husbandName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    value={formData.age}
                    onChange={(e) => handleInputChange("age", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanAmount">Loan Amount</Label>
                  <Input
                    id="loanAmount"
                    type="number"
                    step="0.01"
                    value={formData.loanAmount}
                    onChange={(e) => handleInputChange("loanAmount", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="claimAmount">Claim Amount</Label>
                  <Input
                    id="claimAmount"
                    type="number"
                    step="0.01"
                    value={formData.claimAmount}
                    onChange={(e) => handleInputChange("claimAmount", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="beneficiaryName">Beneficiary Name</Label>
                  <Input
                    id="beneficiaryName"
                    value={formData.beneficiaryName}
                    onChange={(e) => handleInputChange("beneficiaryName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bankName">Bank Name</Label>
                  <Input
                    id="bankName"
                    value={formData.bankName}
                    onChange={(e) => handleInputChange("bankName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bankAccountNo">Bank Account No</Label>
                  <Input
                    id="bankAccountNo"
                    value={formData.bankAccountNo}
                    onChange={(e) => handleInputChange("bankAccountNo", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="ifscCode">IFSC Code</Label>
                  <Input
                    id="ifscCode"
                    value={formData.ifscCode}
                    onChange={(e) => handleInputChange("ifscCode", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="claimStatus">Claim Status</Label>
                  <Select value={formData.claimStatus} onValueChange={(value) => handleInputChange("claimStatus", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="settled">Settled</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="col-span-2">
                  <Label htmlFor="remark1">Remark 1</Label>
                  <Input
                    id="remark1"
                    value={formData.remark1}
                    onChange={(e) => handleInputChange("remark1", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="remark2">Remark 2</Label>
                  <Input
                    id="remark2"
                    value={formData.remark2}
                    onChange={(e) => handleInputChange("remark2", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <Label htmlFor="remark3">Remark 3</Label>
                  <Input
                    id="remark3"
                    value={formData.remark3}
                    onChange={(e) => handleInputChange("remark3", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanStatus">Loan Status</Label>
                  <Select value={formData.loanStatus} onValueChange={(value) => handleInputChange("loanStatus", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <>
                <div>
                  <Label htmlFor="patientName">Patient Name *</Label>
                  <Input
                    id="patientName"
                    value={formData.patientName}
                    onChange={(e) => handleInputChange("patientName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="patientEmail">Patient Email</Label>
                  <Input
                    id="patientEmail"
                    type="email"
                    value={formData.patientEmail}
                    onChange={(e) => handleInputChange("patientEmail", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="hospital">Hospital *</Label>
                  <Select value={formData.hospital} onValueChange={(value) => handleInputChange("hospital", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Hospital" />
                    </SelectTrigger>
                    <SelectContent>
                      {HOSPITALS.map((hospital) => (
                        <SelectItem key={hospital.value} value={hospital.value}>
                          {hospital.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="treatment">Treatment *</Label>
                  <Input
                    id="treatment"
                    value={formData.treatment}
                    onChange={(e) => handleInputChange("treatment", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="claimAmount">Claim Amount *</Label>
                  <Input
                    id="claimAmount"
                    type="number"
                    value={formData.claimAmount}
                    onChange={(e) => handleInputChange("claimAmount", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="status">Status *</Label>
                  <Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(CLAIM_STATUSES).map(([key, value]) => (
                        <SelectItem key={key} value={value}>
                          {value.charAt(0).toUpperCase() + value.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="admissionDate">Admission Date *</Label>
                  <Input
                    id="admissionDate"
                    type="date"
                    value={formData.admissionDate}
                    onChange={(e) => handleInputChange("admissionDate", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dischargeDate">Discharge Date</Label>
                  <Input
                    id="dischargeDate"
                    type="date"
                    value={formData.dischargeDate}
                    onChange={(e) => handleInputChange("dischargeDate", e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
          
          {(type === "life-insurance" || type === "hospicase") && (
            <div className="col-span-2">
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange("address", e.target.value)}
                rows={3}
              />
            </div>
          )}
          
          <div className="audit-log">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="font-medium">Audit Info:</span>
              This action will be logged with your user ID and timestamp.
            </div>
          </div>
        </form>
        
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" onClick={handleSubmit}>
            {mode === "add" ? "Create" : "Update"} {type === "life-insurance" ? "Policy" : type === "hospicase" ? "Claim" : "User"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
