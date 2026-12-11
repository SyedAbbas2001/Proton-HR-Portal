"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import EmployeeForm from "@/components/EmployeeForm";
import DocumentsCard from "@/components/DocumentsCard";
import { FormPageSkeleton } from "@/components/Skeletons";

export default function EditEmployeePage() {
  const { id } = useParams();
  const router = useRouter();
  const [employee, setEmployee] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/employees/${id}`).then(async (res) => {
      if (res.status === 401) return router.push("/login");
      if (!res.ok) return setError("Employee not found");
      setEmployee(await res.json());
    });
  }, [id, router]);

  if (error) {
    return (
      <>
        <PageHeader back={{ href: "/employees", label: "Back to employees" }} title="Edit employee" />
        <div className="alert">{error}</div>
      </>
    );
  }
  // Show the skeleton until the data has loaded, so the form opens already filled in
  if (!employee) return <FormPageSkeleton title="Edit employee" />;

  return (
    <>
      <PageHeader
        back={{ href: `/employees/${id}`, label: "Back to profile" }}
        title="Edit employee"
        description={employee.name}
      />
      <EmployeeForm employee={employee} />
      {/* documents are saved immediately when added or deleted, independent of the Save changes button */}
      <div style={{ maxWidth: 880, marginTop: 20 }}>
        <DocumentsCard employeeId={employee._id} />
      </div>
    </>
  );
}
