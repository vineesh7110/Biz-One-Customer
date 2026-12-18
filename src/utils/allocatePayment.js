// Payment allocation utility for Bizpole (TypeScript)
// Allocates advance payment to services based on business rules
/**
 * Allocates advance payment among services based on priority rules.
 * @param services Array of service objects (with fee fields as strings)
 * @param advanceAmount Total advance amount to allocate
 * @param gstRate GST rate (e.g., 0.18 for 18%)
 * @returns Updated services array with allocation fields
 */
export function allocatePayment(services, advanceAmount) {
    if (!Array.isArray(services) || services.length === 0) {
        throw new Error("Services array is required");
    }
    let remainingAmount = advanceAmount;
    // Step 1: Check if Name Reservation service exists
    const nameReservation = services.find(s => s.ServiceName && s.ServiceName.toLowerCase().includes("name reservation"));
    if (nameReservation) {
        const govFee = parseFloat(nameReservation.GovernmentFee) || 0;
        // Allocate full government fee for name reservation service
        nameReservation.AllocatedGovtFee = Math.min(govFee, remainingAmount);
        remainingAmount -= nameReservation.AllocatedGovtFee;
    }
    // Step 2: Allocate ProfessionalFee for all services
    for (const service of services) {
        const prof = parseFloat(service.ProfessionalFee || '0');
        service.AllocatedProfessionalFee = Math.min(prof, remainingAmount);
        remainingAmount -= service.AllocatedProfessionalFee;
    }
    // Step 3: Allocate VendorFee for all services
    for (const service of services) {
        const vend = parseFloat(service.VendorFee || '0');
        service.AllocatedVendorFee = Math.min(vend, remainingAmount);
        remainingAmount -= service.AllocatedVendorFee;
    }
    // Step 4: Allocate GovernmentFee for all services
    for (const service of services) {
        // If this is the name reservation service and already allocated, skip
        if (nameReservation && service.ID === nameReservation.ID && (service.AllocatedGovtFee || 0) >= (parseFloat(service.GovernmentFee) || 0)) {
            continue;
        }
        const gov = parseFloat(service.GovernmentFee || '0');
        service.AllocatedGovtFee = (service.AllocatedGovtFee || 0) + Math.min(gov, remainingAmount);
        remainingAmount -= (service.AllocatedGovtFee || 0);
    }
    // Step 5: Allocate ContractFee for all services
    for (const service of services) {
        const cont = parseFloat(service.ContractFee || '0');
        service.AllocatedContractFee = Math.min(cont, remainingAmount);
        remainingAmount -= service.AllocatedContractFee;
    }
    return services;
}
