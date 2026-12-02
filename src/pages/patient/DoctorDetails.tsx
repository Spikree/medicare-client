import BreadcrumbElement from "@/components/BreadcrumbElement";
import DoctorDetailsComponent from "@/components/DoctorDetailsComponent";
import PageHeader from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PatientStore } from "@/store/PatientStore";
import type { DoctorDetailsInterface } from "@/store/PatientStore";

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import MedicalRecordDetailsDialog from "@/components/MedicalRecordDetailsDialog";
import PatientLabResultsByDoctor from "@/components/PatientLabResultsByDoctor";

const DoctorDetails = () => {
  const { doctorId, doctorName, doctorStatus } = useParams();
  const name = doctorName?.trim();
  const title = !name ? "Doctor details" : /^dr(?:\.\s*|\s+|$)/i.test(name) ? name : `Dr. ${name}`;
  const {
    getDoctorDetails,
    doctorDetailsList,
    getPatientReviews,
    addPatientReview,
    patientReview,
    getLabResultsByDoctor,
    isFetchingLabResultsByDoctor,
    LabResultsByDoctorList,
    isFetchingPatientReviews,
    isFetchingDoctorDetails,
    getDoctorDataAccessInfo,
    doctorDataAccessInfo,
    giveDoctorDataAccess,
    removeDataAccessFromDoctor
  } = PatientStore();

  const [selectedRecord, setSelectedRecord] =
    useState<DoctorDetailsInterface | null>(null);
  const [isViewMoreDialogOpen, setIsViewMoreDialogOpen] =
    useState<boolean>(false);
  const [showPatientFeedbackModel, setShowPatientFeedbackModel] =
    useState<boolean>(false);

  useEffect(() => {
    if (doctorId) {
      getDoctorDetails(doctorId);
      getDoctorDataAccessInfo(doctorId);
    }
  }, [doctorId, getDoctorDetails, getDoctorDataAccessInfo]);

  const handleViewMore = (record: DoctorDetailsInterface) => {
    setSelectedRecord(record);
    setIsViewMoreDialogOpen(true);
  };

  const patientFeedbackModelView = () => {
    setShowPatientFeedbackModel((prev) => !prev);
  };

  const getPatientReviewsForMedicalRecord = (patientDetailId: string) => {
    getPatientReviews(patientDetailId);
  };

  const addPatientFeedback = (
    patientDetailId: string,
    patientReview: string,
    sideEffects: string,
    reviewBy: string
  ) => {
    addPatientReview(patientDetailId, patientReview, sideEffects, reviewBy);
  };

  const breadcrumbItems: { name: string; link: string }[] = [];

  return (
    <Dialog>
      <div className="space-y-6">
        <div className="space-y-4">
          <BreadcrumbElement
            items={breadcrumbItems}
            currentPage="Doctor details"
          />
          <PageHeader
            title={title}
            description="Records this clinician has authored, and the labs they can see."
            actions={
              <Badge variant={doctorStatus === "current" ? "success" : "muted"}>
                {doctorStatus === "current" ? "Current" : "Past"}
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
              {doctorStatus && (
                <DoctorDetailsComponent
                giveDoctorDataAccess={giveDoctorDataAccess}
                removeDataAccessFromDoctor={removeDataAccessFromDoctor}
                doctorDataAccessInfo={doctorDataAccessInfo}
                  doctorDetailsList={doctorDetailsList}
                  handleViewMore={handleViewMore}
                  doctorStatus={doctorStatus}
                  isFetchingDoctorDetails={isFetchingDoctorDetails}
                />
              )}

              {selectedRecord && (
                <MedicalRecordDetailsDialog
                  patientStatus={doctorStatus}
                  setIsDialogOpen={setIsViewMoreDialogOpen}
                  isDialogOpen={isViewMoreDialogOpen}
                  selectedRecord={selectedRecord}
                  showPatientFeedbackModel={showPatientFeedbackModel}
                  patientFeedbackModelView={patientFeedbackModelView}
                  getPatientReviewsForMedicalRecord={
                    getPatientReviewsForMedicalRecord
                  }
                  addPatientFeedback={addPatientFeedback}
                  patientReview={patientReview}
                  isFetchingPatientReviews={isFetchingPatientReviews}
                />
              )}
            </TabsContent>

            <TabsContent value="old" className="mt-0">
              {/* add patient lab results by current doctor component */}
              {doctorId && (
                <PatientLabResultsByDoctor
                  doctorId={doctorId}
                  getLabResultsByDoctor={getLabResultsByDoctor}
                  LabResultsByDoctorList={LabResultsByDoctorList}
                  isFetchingLabResultsByDoctor={isFetchingLabResultsByDoctor}
                />
              )}
            </TabsContent>
          </Card>
        </Tabs>
      </div>
    </Dialog>
  );
};

export default DoctorDetails;
