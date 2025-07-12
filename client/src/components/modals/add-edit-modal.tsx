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
      ? ["clientName", "clientEmail", "policyAmount", "premium", "status", "state", "branch"]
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
          clientName: formData.clientName,
          clientEmail: formData.clientEmail,
          phone: formData.phone,
          address: formData.address,
          policyAmount: formData.policyAmount,
          premium: formData.premium,
          status: formData.status,
          state: formData.state,
          branch: formData.branch,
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
                  <Label htmlFor="clientName">Client Name *</Label>
                  <Input
                    id="clientName"
                    value={formData.clientName}
                    onChange={(e) => handleInputChange("clientName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="clientEmail">Email *</Label>
                  <Input
                    id="clientEmail"
                    type="email"
                    value={formData.clientEmail}
                    onChange={(e) => handleInputChange("clientEmail", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="policyAmount">Policy Amount *</Label>
                  <Input
                    id="policyAmount"
                    type="number"
                    value={formData.policyAmount}
                    onChange={(e) => handleInputChange("policyAmount", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="premium">Premium *</Label>
                  <Input
                    id="premium"
                    type="number"
                    value={formData.premium}
                    onChange={(e) => handleInputChange("premium", e.target.value)}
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
                      {Object.entries(POLICY_STATUSES).map(([key, value]) => (
                        <SelectItem key={key} value={value}>
                          {value.charAt(0).toUpperCase() + value.slice(1)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="state">State *</Label>
                  <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select State" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map((state) => (
                        <SelectItem key={state.value} value={state.value}>
                          {state.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="branch">Branch *</Label>
                  <Select value={formData.branch} onValueChange={(value) => handleInputChange("branch", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {BRANCHES.map((branch) => (
                        <SelectItem key={branch.value} value={branch.value}>
                          {branch.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                  />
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
