import { useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3002";

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  createdBy?: string;
  assignedTo?: string[];
}

interface UpdateTaskBody {
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  assignedTo: string[];
}

export default function EditTask({
  token,
  taskId,
  onClose,
  onTaskUpdate,
}: {
  token?: string;
  taskId: string;
  onClose: () => void;
  onTaskUpdate: (updatedTask: Task) => void;
}) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
  });

  const [assignedUsers, setAssignedUsers] = useState<string[]>([]);
  const [newUserEmail, setNewUserEmail] = useState("");

  // Fetch task details
  useEffect(() => {
    if (!token) return;

    const fetchTask = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/task/id/${taskId}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!response.ok) throw new Error("Failed to fetch task");

        const data = await response.json();
        const task = data.Task;

        const formatDate = (dateString: string) => {
          if (!dateString) return "";
          const date = new Date(dateString);
          return date.toISOString().split("T")[0];
        };

        setFormData({
          title: task.Title || "",
          description: task.Description || "",
          startDate: formatDate(task.StartDate),
          endDate: formatDate(task.EndDate),
        });

        setAssignedUsers(task.AssignedTo || []);
      } catch (error) {
        console.error(error);
      }
    };
    fetchTask();
  }, [taskId, token]);

  if (!token) {
    return <p>No token provided. Please log in.</p>;
  }

  // Handle text inputs
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  
  // Remove user
  const handleRemoveUser = (email: string) => {
    setAssignedUsers((prev) => prev.filter((u) => u !== email));
  };

  // Add new user
  const handleAddUser = () => {
    if (newUserEmail && !assignedUsers.includes(newUserEmail)) {
      setAssignedUsers((prev) => [...prev, newUserEmail]);
      setNewUserEmail("");
    }
  };

  // Submit update
  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

  const body: UpdateTaskBody = {
    title: formData.title,
    description: formData.description,
    startDate: new Date(formData.startDate).toISOString(),
    endDate: new Date(formData.endDate).toISOString(),
    assignedTo: assignedUsers,
  };
 


    try {
      const response = await fetch(`${API_BASE_URL}/task/${taskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });
      const data = await response.json();

       if (!response.ok) {
      throw new Error(data.message || "Failed to update task");
    }
      const updatedTask = data.Task;
      onTaskUpdate(updatedTask);
      onClose();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="w-full">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Edit Task</h2>

      <form className="space-y-5" onSubmit={handleUpdate}>
        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            name="title"
            value={formData.title}
            onChange={handleChange}
            type="text"
            placeholder="Enter task title"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description <span className="text-red-500">*</span>
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Enter task description"
            rows={3}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        {/* Assigned Users */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Assigned Users
          </label>

          {/* Show assigned users as chips */}
          <div className="flex flex-wrap gap-2 mb-2">
            {assignedUsers.map((email) => (
              <span
                key={email}
                className="flex items-center bg-gray-200 text-gray-800 px-2 py-1 rounded-full text-sm"
              >
                {email}
                <button
                  type="button"
                  onClick={() => handleRemoveUser(email)}
                  className="ml-2 text-red-500 hover:text-red-700 font-bold"
                >
                  ✕
                </button>
              </span>
            ))}
          </div>

          {/* Add new user */}
          <div className="flex gap-2">
            <input
              type="email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              placeholder="Enter assignee email"
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleAddUser}
              className="bg-green-500 text-white px-3 py-2 rounded-lg hover:bg-green-600"
            >
              Add
            </button>
          </div>
        </div>

        {/* Start Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Start Date <span className="text-red-500">*</span>
          </label>
          <input
            name="startDate"
            value={formData.startDate}
            onChange={handleChange}
            type="date"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        {/* End Date */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            End Date <span className="text-red-500">*</span>
          </label>
          <input
            name="endDate"
            value={formData.endDate}
            onChange={handleChange}
            min={formData.startDate}
            type="date"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            required
          />
        </div>

        {/* Submit */}
        <div>
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-indigo-700 transition duration-200"
          >
            Update Task
          </button>
        </div>
      </form>
    </div>
  );
}
