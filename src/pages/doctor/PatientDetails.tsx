import { DoctorStore } from "@/store/DoctorStore";
import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";

import { Dialog } from "@/components/ui/dialog";
import { Activity } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BreadcrumbElement from "@/components/BreadcrumbElement";
import PageHeader from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import MedicalRecords from "@/components/MedicalRecords";
import { toast } from "sonner";
import MedicalRecordDetailsDialog from "@/components/MedicalRecordDetailsDialog";
import type { PatientDetails } from "@/store/DoctorStore";
import PatientLabResultsComponent from "@/components/PatientLabResultsComponent";
import { downloadPatientDataPdf } from "@/utils/downloadPatientData";
import { type PatientAllData } from "@/store/PatientStore";

const PatientDetailsPage = () => {
  const { patientId, patientName, patientStatus } = useParams();
  const {
    getPatientDetails,
    patientDetailsList,
    uploadLabResults,
    getPatientLabResults,
    patientLabResults,
    addPatientDetails,
    addPatientReview,
    getPatientReviews,
    patientReview,
    getAllPatientInfo,
    fetchingPatientDetails,
    isFetchingPatientReviews
  } = DoctorStore();
  const [selectedRecord, setSelectedRecord] = useState<PatientDetails | null>(
    null
  );
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [isUploadLabResultsDialogOpen, setIsUploadLabResultsDialogOpen] =
    useState<boolean>(false);
  const [isUploadPatientsDialogOpen, setIsUploadPatientsDialogOpen] =
    useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [labResultTitle, setLabResultTitle] = useState("");
  const [disease, setDisease] = useState("");
  const [symptom, setSymptom] = useState("");
  const [showPatientFeedbackModel, setShowPatientFeedbackModel] =
    useState(false);
  const [patientExperience, setPatientExperience] = useState("");
  const [medicationPrescribed, setMedicationPrescribed] = useState("");
  const [
    showPatientDetailsByCurrentDoctor,
    setShowPatientDetailsByCurrentDoctor,
  ] = useState<boolean>(false);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const getAllPatientData = () => {
    if (patientId) {
      getAllPatientInfo(patientId)
        .then((patientData) => {
          if (patientData) {
            downloadPatientDataPdf(patientData as unknown as PatientAllData);
          }
        })
        .catch((error) => {
          console.error("Failed to fetch patient data:", error);
        });
    }
  };

  const getPatientReviewsForMedicalRecord = (patientDetailId: string) => {
    getPatientReviews(patientDetailId);
  };

  const patientFeedbackModelView = () => {
    setShowPatientFeedbackModel((prev) => !prev);
  };

  const addPatientFeedback = (
    patientDetailId: string,
    patientReview: string,
    sideEffects: string,
    reviewBy: string
  ) => {
    addPatientReview(patientDetailId, patientReview, sideEffects, reviewBy);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      console.log("Selected file:", file.name);
    }
  };

  const addPatientRecords = async () => {
    if (patientId && disease && symptom && medicationPrescribed) {
      await addPatientDetails(
        patientId,
        disease,
        symptom,
        patientExperience,
        medicationPrescribed
      );
      setDisease("");
      setSymptom("");
      setPatientExperience("");
      setMedicationPrescribed("");
      await getPatientDetails(patientId);
      setIsUploadPatientsDialogOpen(false);
    }
  };

  const handleFileUpload = () => {
    if (patientId && selectedFile && labResultTitle) {
      uploadLabResults(patientId, selectedFile, labResultTitle)
        .then(() => {
          setSelectedFile(null);
          setLabResultTitle("");
          setIsUploadLabResultsDialogOpen(false);
          getPatientLabResults(patientId || "");
        })
        .catch(() => {});
    } else {
      toast.error("All the fields are required");
    }
  };

  useEffect(() => {
    getPatientDetails(patientId || "");
    getPatientLabResults(patientId || "");
  }, [getPatientDetails, patientId, getPatientLabResults]);

  if (!patientDetailsList) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="h-4 w-4 animate-spin text-primary" />
          Loading patient details…
        </div>
      </div>
    );
  }

  const handleViewMore = (record: PatientDetails) => {
    setSelectedRecord(record);
    setIsDialogOpen(true);
  };

  const breadcrumbItems: { name: string; link: string }[] = [];

  return (
    <Dialog>
      <div className="space-y-6">
        <div className="space-y-4">
          <BreadcrumbElement
            items={breadcrumbItems}
            currentPage="Patient details"
          />
          <PageHeader
            title={patientName ?? "Patient details"}
            description="Visit history, prescriptions, and uploaded lab results."
            titleBadge={
              <Badge variant={patientStatus === "current" ? "success" : "muted"}>
                {patientStatus === "current" ? "Current patient" : "Discharged"}
              </Badge>
            }
          />
        </div>

        <Tabs defaultValue="current" className="flex flex-col gap-5">
          <TabsList className="self-stretch sm:self-start">
            <TabsTrigger
              className="flex-1 border border-transparent px-4 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none sm:flex-none"
              value="current"
            >
              Patient record
            </TabsTrigger>
            <TabsTrigger
              className="flex-1 border border-transparent px-4 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none sm:flex-none"
              value="old"
            >
              Lab results
            </TabsTrigger>
          </TabsList>

          <Card className="p-5">
            <TabsContent value="current" className="mt-0">
              <MedicalRecords
              patientStatus={patientStatus}
              fetchingPatientDetails={fetchingPatientDetails}
                handleViewMore={handleViewMore}
                disease={disease}
                symptom={symptom}
                patientExperience={patientExperience}
                medicationPrescribed={medicationPrescribed}
                setSymptom={setSymptom}
                setPatientExperience={setPatientExperience}
                setMedicationPrescribed={setMedicationPrescribed}
                setDisease={setDisease}
                addPatientRecords={addPatientRecords}
                patientDetailsList={patientDetailsList}
                setShowPatientDetailsByCurrentDoctor={
                  setShowPatientDetailsByCurrentDoctor
                }
                showPatientDetailsByCurrentDoctor={
                  showPatientDetailsByCurrentDoctor
                }
                isUploadPatientsDialogOpen={isUploadPatientsDialogOpen}
                setIsUploadPatientsDialogOpen={setIsUploadPatientsDialogOpen}
                getAllPatientData={getAllPatientData}
              />

              {/* Details Dialog */}
              {selectedRecord && (
                <MedicalRecordDetailsDialog
                patientStatus={patientStatus}
                isFetchingPatientReviews={isFetchingPatientReviews}
                  patientReview={patientReview}
                  setIsDialogOpen={setIsDialogOpen}
                  isDialogOpen={isDialogOpen}
                  selectedRecord={selectedRecord}
                  showPatientFeedbackModel={showPatientFeedbackModel}
                  patientFeedbackModelView={patientFeedbackModelView}
                  getPatientReviewsForMedicalRecord={
                    getPatientReviewsForMedicalRecord
                  }
                  addPatientFeedback={addPatientFeedback}
                />
              )}
            </TabsContent>

            <TabsContent value="old" className="mt-0">
              <PatientLabResultsComponent
                patientLabResults={patientLabResults}
                setIsUploadLabResultsDialogOpen={
                  setIsUploadLabResultsDialogOpen
                }
                isUploadLabResultsDialogOpen={isUploadLabResultsDialogOpen}
                labResultTitle={labResultTitle}
                setLabResultTitle={setLabResultTitle}
                fileInputRef={fileInputRef}
                handleFileChange={handleFileChange}
                selectedFile={selectedFile}
                handleClick={handleClick}
                handleFileUpload={handleFileUpload}
              />
            </TabsContent>
          </Card>
        </Tabs>
      </div>
    </Dialog>
  );
};


export default PatientDetailsPage;
