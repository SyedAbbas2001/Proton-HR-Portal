import PageHeader from "@/components/PageHeader";
import EmployeeForm from "@/components/EmployeeForm";

export default function NewEmployeePage() {
  return (
    <>
      <PageHeader
        back={{ href: "/employees", label: "Back to employees" }}
        title="Add employee"
        description="Create a new employee record."
      />
      <EmployeeForm />
    </>
  );
}
