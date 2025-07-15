import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { STATES, BRANCHES, HOSPITALS, POLICY_STATUSES, CLAIM_STATUSES, RECO_NON_RECO, BANK_PASSBOOK, ICL_STATUS, LOAN_STATUS } from "@/lib/constants";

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
    // Life insurance comprehensive fields
    docReceivedDate: "",
    insurerName: "",
    recoNonReco: "",
    state: "",
    branch: "",
    clientId: "",
    loanId: "",
    covidVishwasLoanId: "",
    centerId: "",
    insuranceLoanId: "",
    clientName: "",
    husbandName: "",
    centreName: "",
    deceasedPerson: "",
    deceasedPersonName: "",
    age: "",
    deathDate: "",
    causeOfDeath: "",
    loanAmount: "",
    loanName: "",
    fundSource: "",
    loanDisbursementDate: "",
    loanPurpose: "",
    posAtTimeOfDeath: "",
    clientInsuredAmt: "",
    claimAmount: "",
    iclCreatedDate: "",
    days: "",
    bucket: "",
    kyc: "",
    bankPassbook: "",
    claimSentDate: "",
    coi: "",
    beneficiaryName: "",
    bankName: "",
    bankAccountNo: "",
    ifscCode: "",
    chequeNeft: "",
    chequeSentDate: "",
    neftDate: "",
    iclStatus: "",
    insuranceLoanClosedDate: "",
    claimStatus: "",
    remark1: "",
    remark2: "",
    remark3: "",
    clientNeftDate: "",
    revisedPaymentLightClient: "",
    me: "",
    amountMissMatchCovidVishwas: "",
    finfluxBranch: "",
    loanStatus: "",
    
    // Hospicase specific
    patientName: "",
    patientEmail: "",
    hospital: "",
    treatment: "",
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
        // Life insurance comprehensive fields
        srNo: data.srNo || "",
        docReceivedDate: data.docReceivedDate || "",
        insurerName: data.insurerName || "",
        recoNonReco: data.recoNonReco || "",
        state: data.state || "",
        branch: data.branch || "",
        clientId: data.clientId || "",
        loanId: data.loanId || "",
        covidVishwasLoanId: data.covidVishwasLoanId || "",
        centerId: data.centerId || "",
        insuranceLoanId: data.insuranceLoanId || "",
        clientName: data.clientName || data.patientName || "",
        husbandName: data.husbandName || "",
        centreName: data.centreName || "",
        deceasedPerson: data.deceasedPerson || "",
        deceasedPersonName: data.deceasedPersonName || "",
        age: data.age || "",
        deathDate: data.deathDate || "",
        causeOfDeath: data.causeOfDeath || "",
        loanAmount: data.loanAmount || "",
        loanName: data.loanName || "",
        fundSource: data.fundSource || "",
        loanDisbursementDate: data.loanDisbursementDate || "",
        loanPurpose: data.loanPurpose || "",
        posAtTimeOfDeath: data.posAtTimeOfDeath || "",
        clientInsuredAmt: data.clientInsuredAmt || "",
        claimAmount: data.claimAmount || "",
        iclCreatedDate: data.iclCreatedDate || "",
        days: data.days || "",
        bucket: data.bucket || "",
        kyc: data.kyc || "",
        bankPassbook: data.bankPassbook || "",
        claimSentDate: data.claimSentDate || "",
        coi: data.coi || "",
        beneficiaryName: data.beneficiaryName || "",
        bankName: data.bankName || "",
        bankAccountNo: data.bankAccountNo || "",
        ifscCode: data.ifscCode || "",
        chequeNeft: data.chequeNeft || "",
        chequeSentDate: data.chequeSentDate || "",
        neftDate: data.neftDate || "",
        iclStatus: data.iclStatus || "",
        insuranceLoanClosedDate: data.insuranceLoanClosedDate || "",
        claimStatus: data.claimStatus || "",
        remark1: data.remark1 || "",
        remark2: data.remark2 || "",
        remark3: data.remark3 || "",
        clientNeftDate: data.clientNeftDate || "",
        revisedPaymentLightClient: data.revisedPaymentLightClient || "",
        me: data.me || "",
        amountMissMatchCovidVishwas: data.amountMissMatchCovidVishwas || "",
        finfluxBranch: data.finfluxBranch || "",
        loanStatus: data.loanStatus || "",
        
        // Hospicase specific
        patientName: data.patientName || "",
        patientEmail: data.patientEmail || "",
        hospital: data.hospital || "",
        treatment: data.treatment || "",
        admissionDate: data.admissionDate ? new Date(data.admissionDate).toISOString().split('T')[0] : "",
        dischargeDate: data.dischargeDate ? new Date(data.dischargeDate).toISOString().split('T')[0] : "",
        
        // User specific
        name: data.name || "",
        email: data.email || "",
        password: "",
        role: data.role || "",
        isActive: data.isActive ?? true,
      });
    } else {
      // Reset to default values
      setFormData({
        srNo: "",
        docReceivedDate: "",
        insurerName: "",
        recoNonReco: "",
        state: "",
        branch: "",
        clientId: "",
        loanId: "",
        covidVishwasLoanId: "",
        centerId: "",
        insuranceLoanId: "",
        clientName: "",
        husbandName: "",
        centreName: "",
        deceasedPerson: "",
        deceasedPersonName: "",
        age: "",
        deathDate: "",
        causeOfDeath: "",
        loanAmount: "",
        loanName: "",
        fundSource: "",
        loanDisbursementDate: "",
        loanPurpose: "",
        posAtTimeOfDeath: "",
        clientInsuredAmt: "",
        claimAmount: "",
        iclCreatedDate: "",
        days: "",
        bucket: "",
        kyc: "",
        bankPassbook: "",
        claimSentDate: "",
        coi: "",
        beneficiaryName: "",
        bankName: "",
        bankAccountNo: "",
        ifscCode: "",
        chequeNeft: "",
        chequeSentDate: "",
        neftDate: "",
        iclStatus: "",
        insuranceLoanClosedDate: "",
        claimStatus: "",
        remark1: "",
        remark2: "",
        remark3: "",
        clientNeftDate: "",
        revisedPaymentLightClient: "",
        me: "",
        amountMissMatchCovidVishwas: "",
        finfluxBranch: "",
        loanStatus: "",
        patientName: "",
        patientEmail: "",
        hospital: "",
        treatment: "",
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

  const handleStateChange = (stateValue: string) => {
    setFormData(prev => ({
      ...prev,
      state: stateValue,
      branch: "" // Reset branch when state changes
    }));
  };

  // Filter branches based on selected state
  const filteredBranches = formData.state 
    ? BRANCHES.filter(branch => branch.state === formData.state)
    : BRANCHES;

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
          docReceivedDate: formData.docReceivedDate || null,
          insurerName: formData.insurerName || null,
          recoNonReco: formData.recoNonReco || null,
          state: formData.state || null,
          branch: formData.branch || null,
          clientId: formData.clientId || null,
          loanId: formData.loanId || null,
          covidVishwasLoanId: formData.covidVishwasLoanId || null,
          centerId: formData.centerId || null,
          insuranceLoanId: formData.insuranceLoanId || null,
          clientName: formData.clientName,
          husbandName: formData.husbandName || null,
          centreName: formData.centreName || null,
          deceasedPerson: formData.deceasedPerson || null,
          deceasedPersonName: formData.deceasedPersonName || null,
          age: formData.age ? parseInt(formData.age) : null,
          deathDate: formData.deathDate || null,
          causeOfDeath: formData.causeOfDeath || null,
          loanAmount: formData.loanAmount ? parseFloat(formData.loanAmount) : null,
          loanName: formData.loanName || null,
          fundSource: formData.fundSource || null,
          loanDisbursementDate: formData.loanDisbursementDate || null,
          loanPurpose: formData.loanPurpose || null,
          posAtTimeOfDeath: formData.posAtTimeOfDeath ? parseFloat(formData.posAtTimeOfDeath) : null,
          clientInsuredAmt: formData.clientInsuredAmt ? parseFloat(formData.clientInsuredAmt) : null,
          claimAmount: formData.claimAmount ? parseFloat(formData.claimAmount) : null,
          iclCreatedDate: formData.iclCreatedDate || null,
          days: formData.days ? parseInt(formData.days) : null,
          bucket: formData.bucket || null,
          kyc: formData.kyc || null,
          bankPassbook: formData.bankPassbook || null,
          claimSentDate: formData.claimSentDate || null,
          coi: formData.coi || null,
          beneficiaryName: formData.beneficiaryName || null,
          bankName: formData.bankName || null,
          bankAccountNo: formData.bankAccountNo || null,
          ifscCode: formData.ifscCode || null,
          chequeNeft: formData.chequeNeft || null,
          chequeSentDate: formData.chequeSentDate || null,
          neftDate: formData.neftDate || null,
          iclStatus: formData.iclStatus || null,
          insuranceLoanClosedDate: formData.insuranceLoanClosedDate || null,
          claimStatus: formData.claimStatus || "pending",
          remark1: formData.remark1 || null,
          remark2: formData.remark2 || null,
          remark3: formData.remark3 || null,
          clientNeftDate: formData.clientNeftDate || null,
          revisedPaymentLightClient: formData.revisedPaymentLightClient || null,
          me: formData.me || null,
          amountMissMatchCovidVishwas: formData.amountMissMatchCovidVishwas || null,
          finfluxBranch: formData.finfluxBranch || null,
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
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto px-1 pb-4">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4 p-2">
            {type === "life-insurance" ? (
              <>
                <div>
                  <Label htmlFor="docReceivedDate">Doc. Received Date</Label>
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
                      <SelectValue placeholder="Select Type" />
                    </SelectTrigger>
                    <SelectContent>
                      {RECO_NON_RECO.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Select value={formData.state} onValueChange={handleStateChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select State" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map(state => (
                        <SelectItem key={state.value} value={state.value}>{state.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="branch">Branch</Label>
                  <Select value={formData.branch} onValueChange={(value) => handleInputChange("branch", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder={formData.state ? "Select Branch" : "Select State First"} />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredBranches.map(branch => (
                        <SelectItem key={branch.value} value={branch.value}>{branch.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="clientId">Client Id</Label>
                  <Input
                    id="clientId"
                    type="number"
                    value={formData.clientId}
                    onChange={(e) => handleInputChange("clientId", e.target.value)}
                    onInput={(e) => {
                      const target = e.target as HTMLInputElement;
                      target.value = target.value.replace(/[^0-9]/g, '');
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="loanId">Loan ID</Label>
                  <Input
                    id="loanId"
                    type="number"
                    value={formData.loanId}
                    onChange={(e) => handleInputChange("loanId", e.target.value)}
                    onInput={(e) => {
                      const target = e.target as HTMLInputElement;
                      target.value = target.value.replace(/[^0-9]/g, '');
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="covidVishwasLoanId">Covid & Vishwas Loan Id</Label>
                  <Input
                    id="covidVishwasLoanId"
                    value={formData.covidVishwasLoanId}
                    onChange={(e) => handleInputChange("covidVishwasLoanId", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="centerId">Center ID</Label>
                  <Input
                    id="centerId"
                    type="number"
                    value={formData.centerId}
                    onChange={(e) => handleInputChange("centerId", e.target.value)}
                    onInput={(e) => {
                      const target = e.target as HTMLInputElement;
                      target.value = target.value.replace(/[^0-9]/g, '');
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="insuranceLoanId">Insurance Loan Id</Label>
                  <Input
                    id="insuranceLoanId"
                    type="number"
                    value={formData.insuranceLoanId}
                    onChange={(e) => handleInputChange("insuranceLoanId", e.target.value)}
                    onInput={(e) => {
                      const target = e.target as HTMLInputElement;
                      target.value = target.value.replace(/[^0-9]/g, '');
                    }}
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
                  <Label htmlFor="centreName">Centre Name</Label>
                  <Input
                    id="centreName"
                    value={formData.centreName}
                    onChange={(e) => handleInputChange("centreName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="deceasedPerson">Deceased Person</Label>
                  <Input
                    id="deceasedPerson"
                    value={formData.deceasedPerson}
                    onChange={(e) => handleInputChange("deceasedPerson", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="deceasedPersonName">Deceased Person Name</Label>
                  <Input
                    id="deceasedPersonName"
                    value={formData.deceasedPersonName}
                    onChange={(e) => handleInputChange("deceasedPersonName", e.target.value)}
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
                  <Label htmlFor="deathDate">Death of Date</Label>
                  <Input
                    id="deathDate"
                    type="date"
                    value={formData.deathDate}
                    onChange={(e) => handleInputChange("deathDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="causeOfDeath">Cause of Death</Label>
                  <Input
                    id="causeOfDeath"
                    value={formData.causeOfDeath}
                    onChange={(e) => handleInputChange("causeOfDeath", e.target.value)}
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
                  <Label htmlFor="loanName">Loan Name</Label>
                  <Input
                    id="loanName"
                    value={formData.loanName}
                    onChange={(e) => handleInputChange("loanName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="fundSource">Fund Source</Label>
                  <Input
                    id="fundSource"
                    value={formData.fundSource}
                    onChange={(e) => handleInputChange("fundSource", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanDisbursementDate">Loan Disbursement Date</Label>
                  <Input
                    id="loanDisbursementDate"
                    type="date"
                    value={formData.loanDisbursementDate}
                    onChange={(e) => handleInputChange("loanDisbursementDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanPurpose">Loan Purpose</Label>
                  <Input
                    id="loanPurpose"
                    value={formData.loanPurpose}
                    onChange={(e) => handleInputChange("loanPurpose", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="posAtTimeOfDeath">POS at the time of death (Light)</Label>
                  <Input
                    id="posAtTimeOfDeath"
                    type="number"
                    step="0.01"
                    value={formData.posAtTimeOfDeath}
                    onChange={(e) => handleInputChange("posAtTimeOfDeath", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="clientInsuredAmt">Client Insured Amt</Label>
                  <Input
                    id="clientInsuredAmt"
                    type="number"
                    step="0.01"
                    value={formData.clientInsuredAmt}
                    onChange={(e) => handleInputChange("clientInsuredAmt", e.target.value)}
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
                  <Label htmlFor="iclCreatedDate">ICL Created Date</Label>
                  <Input
                    id="iclCreatedDate"
                    type="date"
                    value={formData.iclCreatedDate}
                    onChange={(e) => handleInputChange("iclCreatedDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="days">Days</Label>
                  <Input
                    id="days"
                    type="number"
                    value={formData.days}
                    onChange={(e) => handleInputChange("days", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bucket">Bucket</Label>
                  <Input
                    id="bucket"
                    value={formData.bucket}
                    onChange={(e) => handleInputChange("bucket", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="kyc">KYC</Label>
                  <Input
                    id="kyc"
                    value={formData.kyc}
                    onChange={(e) => handleInputChange("kyc", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="bankPassbook">Bank Passbook</Label>
                  <Select value={formData.bankPassbook} onValueChange={(value) => handleInputChange("bankPassbook", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {BANK_PASSBOOK.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="claimSentDate">Claim Sent Date</Label>
                  <Input
                    id="claimSentDate"
                    type="date"
                    value={formData.claimSentDate}
                    onChange={(e) => handleInputChange("claimSentDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="coi">COI</Label>
                  <Input
                    id="coi"
                    value={formData.coi}
                    onChange={(e) => handleInputChange("coi", e.target.value)}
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
                  <Label htmlFor="chequeNeft">Cheque/NEFT</Label>
                  <Select value={formData.chequeNeft} onValueChange={(value) => handleInputChange("chequeNeft", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cheque">Cheque</SelectItem>
                      <SelectItem value="neft">NEFT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="chequeSentDate">Cheque Sent Date</Label>
                  <Input
                    id="chequeSentDate"
                    type="date"
                    value={formData.chequeSentDate}
                    onChange={(e) => handleInputChange("chequeSentDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="neftDate">NEFT Date</Label>
                  <Input
                    id="neftDate"
                    type="date"
                    value={formData.neftDate}
                    onChange={(e) => handleInputChange("neftDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="iclStatus">ICL Status</Label>
                  <Select value={formData.iclStatus} onValueChange={(value) => handleInputChange("iclStatus", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {ICL_STATUS.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="insuranceLoanClosedDate">Insurance Loan Closed Date</Label>
                  <Input
                    id="insuranceLoanClosedDate"
                    type="date"
                    value={formData.insuranceLoanClosedDate}
                    onChange={(e) => handleInputChange("insuranceLoanClosedDate", e.target.value)}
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
                  <Label htmlFor="clientNeftDate">Client NEFT Date</Label>
                  <Input
                    id="clientNeftDate"
                    type="date"
                    value={formData.clientNeftDate}
                    onChange={(e) => handleInputChange("clientNeftDate", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="revisedPaymentLightClient">REVISED PAYMENT LIGHT & Client</Label>
                  <Input
                    id="revisedPaymentLightClient"
                    value={formData.revisedPaymentLightClient}
                    onChange={(e) => handleInputChange("revisedPaymentLightClient", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="me">ME</Label>
                  <Input
                    id="me"
                    value={formData.me}
                    onChange={(e) => handleInputChange("me", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="amountMissMatchCovidVishwas">Amount Miss Match of Covid & Vishwas</Label>
                  <Input
                    id="amountMissMatchCovidVishwas"
                    value={formData.amountMissMatchCovidVishwas}
                    onChange={(e) => handleInputChange("amountMissMatchCovidVishwas", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="finfluxBranch">Finflux Branch</Label>
                  <Input
                    id="finfluxBranch"
                    value={formData.finfluxBranch}
                    onChange={(e) => handleInputChange("finfluxBranch", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="loanStatus">Loan Status</Label>
                  <Select value={formData.loanStatus} onValueChange={(value) => handleInputChange("loanStatus", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      {LOAN_STATUS.map(option => (
                        <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : type === "user" ? (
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
          
          {type === "hospicase" && (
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
        </div>
        
        <DialogFooter className="flex-shrink-0">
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
