import axiosClient from './axiosClient';

// Loads departments from the real API (public endpoint).
// Returns the same { data, notice } shape the pages already use.
export async function getDepartments() {
  try {
    const { data } = await axiosClient.get('/departments');
    const list = Array.isArray(data) ? data : [];
    return {
      data: list.map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description ?? '',
        serviceFee: Number(d.fee),
        // The API does not return doctors yet. Leave undefined so the card hides that section.
        doctors: d.doctors,
      })),
      notice: null,
    };
  } catch (err) {
    const message = err?.response?.data?.message;
    throw new Error(
      typeof message === 'string'
        ? message
        : 'We could not load hospital departments. Check your connection and try again.',
    );
  }
}
