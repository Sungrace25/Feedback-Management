export function routeFeedback(categories: string[], procedureDept?: string): string {
  if (categories.includes('COMPLAINT') || categories.includes('STAFF_BEHAVIOR')) {
    return 'MANAGEMENT';
  }
  if (categories.includes('FACILITY_ENVIRONMENT') || categories.includes('SCHEDULING_WAIT_TIMES') || categories.includes('PRICING_TRANSPARENCY')) {
    return 'ADMIN';
  }
  if (categories.includes('CLINICAL_OUTCOMES') || categories.includes('POST_CARE_SUPPORT')) {
    return procedureDept || 'DERMATOLOGY';
  }
  return procedureDept || 'ADMIN';
}
