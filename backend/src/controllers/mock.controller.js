import Mock from "../models/mock.model.js";

// Get all published mocks from MongoDB
export async function getAllMocks(req, res) {
  try {
    const mocks = await Mock.find().sort({ createdAt: 1 });
    res.status(200).json({ mocks });
  } catch (err) {
    console.error("Error fetching mocks:", err);
    res.status(500).json({ message: "Failed to fetch mocks", error: err.message });
  }
}

// Get single mock by ID
export async function getMockById(req, res) {
  try {
    const mock = await Mock.findOne({ id: req.params.id });
    if (!mock) {
      return res.status(404).json({ message: "Mock test not found" });
    }
    res.status(200).json({ mock });
  } catch (err) {
    console.error("Error fetching mock:", err);
    res.status(500).json({ message: "Failed to fetch mock", error: err.message });
  }
}

// Create or update a mock test (Admin)
export async function saveMock(req, res) {
  try {
    const mockData = req.body;
    if (!mockData.id || !mockData.title) {
      return res.status(400).json({ message: "Mock id and title are required" });
    }

    const mock = await Mock.findOneAndUpdate(
      { id: mockData.id },
      mockData,
      { new: true, upsert: true }
    );

    res.status(200).json({ message: "Mock test saved successfully", mock });
  } catch (err) {
    console.error("Error saving mock:", err);
    res.status(500).json({ message: "Failed to save mock", error: err.message });
  }
}

// Delete a mock test (Admin)
export async function deleteMock(req, res) {
  try {
    const mock = await Mock.findOneAndDelete({ id: req.params.id });
    if (!mock) {
      return res.status(404).json({ message: "Mock test not found" });
    }
    res.status(200).json({ message: "Mock test deleted successfully" });
  } catch (err) {
    console.error("Error deleting mock:", err);
    res.status(500).json({ message: "Failed to delete mock", error: err.message });
  }
}
