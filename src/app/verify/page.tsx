import { Suspense } from "react";
import { getCurrentStudent } from "@/lib/auth";
import { VerifyClient } from "@/components/verify-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Verify Student ID" };

export default async function VerifyPage() {
  const student = await getCurrentStudent();
  return (
    <Suspense>
      <VerifyClient
        signedIn={Boolean(student)}
        viewerName={student?.fullName ?? null}
        viewerMatric={student?.matricNumber ?? null}
      />
    </Suspense>
  );
}
