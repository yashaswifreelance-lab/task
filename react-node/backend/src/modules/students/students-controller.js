const asyncHandler = require("express-async-handler");
const {
  getAllStudents,
  addNewStudent,
  getStudentDetail,
  setStudentStatus,
  updateStudent
} = require("./students-service");


const handleGetAllStudents = asyncHandler(async (req, res) => {
  const students = await getAllStudents(req.query || {});
  res.json({ students });
});


const handleAddStudent = asyncHandler(async (req, res) => {
  const payload = req.body;
  await addNewStudent(payload);
  res.status(201).json({ message: "Student added successfully" });
});


const handleUpdateStudent = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const payload = req.body;

  await updateStudent({ id, ...payload });
  res.json({ message: "Student updated successfully" });
});


const handleGetStudentDetail = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const student = await getStudentDetail(id);
  res.json(student);
});


const handleStudentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const reviewerId = req.user.id;

  await setStudentStatus({
    userId: id,
    reviewerId,
    status
  });

  res.json({ message: "Student status updated successfully" });
});

module.exports = {
  handleGetAllStudents,
  handleGetStudentDetail,
  handleAddStudent,
  handleStudentStatus,
  handleUpdateStudent
};
