// Re-query the studies in the trials index by NCT ID.
//
// The index is a fixed set of studies: five per query term, chosen at the
// first retrieval (2026-11-19). Search ranking on ClinicalTrials.gov drifts,
// so re-running the searches would swap studies in and out and make snapshot
// diffs meaningless. Each refresh keeps the rows and their order, and updates
// the indexed fields from the study record. Changing which studies are indexed
// is a method change and is done by hand.

const API = "https://clinicaltrials.gov/api/v2/studies";
const FIELDS = "NCTId,BriefTitle,OverallStatus,Phase,LeadSponsorName,EnrollmentCount";
export const METHOD_NOTE =
  "A fixed set of studies, five per query term as ClinicalTrials.gov returned them on 2026-11-19, " +
  "re-queried by NCT ID at retrieved_at. Fields are reduced to the index columns. Not a complete trials " +
  "database. Re-query the upstream API before citing a status.";

/** Map a v2 study record onto the index columns, except `query`. */
export function indexFields(study) {
  const p = study.protocolSection;
  return {
    nct_id: p.identificationModule.nctId,
    title: p.identificationModule.briefTitle ?? null,
    status: p.statusModule?.overallStatus ?? null,
    phases: p.designModule?.phases ?? [],
    sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name ?? null,
    enrollment: p.designModule?.enrollmentInfo?.count ?? null,
  };
}

async function fetchStudies(ids) {
  const url = `${API}?${new URLSearchParams({ "filter.ids": ids.join(","), fields: FIELDS, pageSize: "1000" })}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`ClinicalTrials.gov answered ${response.status}`);
  const { studies, nextPageToken } = await response.json();
  if (nextPageToken) throw new Error("ClinicalTrials.gov paged a single ID lookup; raise pageSize");
  return new Map(studies.map((study) => [study.protocolSection.identificationModule.nctId, indexFields(study)]));
}

/** Return refreshed rows and a readable list of what changed. Throws if a study is missing upstream. */
export async function refreshTrials(rows) {
  const current = await fetchStudies([...new Set(rows.map((row) => row.nct_id))].sort());
  const changes = [];
  const refreshed = rows.map((row) => {
    const now = current.get(row.nct_id);
    if (!now) throw new Error(`${row.nct_id} is no longer returned by ClinicalTrials.gov`);
    const next = { query: row.query, ...now };
    for (const field of Object.keys(now)) {
      if (JSON.stringify(row[field]) !== JSON.stringify(next[field])) {
        const change = `${row.nct_id} ${field}: ${JSON.stringify(row[field])} → ${JSON.stringify(next[field])}`;
        // A study indexed under two query terms is one change, not two.
        if (!changes.includes(change)) changes.push(change);
      }
    }
    return next;
  });
  return { rows: refreshed, changes };
}
