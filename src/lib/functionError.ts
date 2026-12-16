// The reason an edge function gave when it refused or failed, for showing to
// staff under a generic message ("Failed to assign incident: Incident not
// found"). supabase.functions.invoke hides the function's answer in the error.
export const functionErrorMessage = async (error: unknown): Promise<string | null> => {
  const response = (error as { context?: unknown } | null)?.context;
  if (response instanceof Response) {
    try {
      const body = await response.clone().json();
      if (body && typeof body.error === 'string') return body.error;
    } catch {
      // Not JSON: nothing more to say
    }
  }
  return error instanceof Error && error.message ? error.message : null;
};
