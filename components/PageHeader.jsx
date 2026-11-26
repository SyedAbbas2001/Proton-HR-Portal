import Link from "next/link";
import { ArrowLeft } from "lucide-react";

// Title block used at the top of every dashboard page
export default function PageHeader({ title, description, actions, back }) {
  return (
    <>
      {back && (
        <Link href={back.href} className="back-link">
          <ArrowLeft size={16} /> {back.label}
        </Link>
      )}
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </>
  );
}
