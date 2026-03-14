"use client";

import { useState, useEffect } from "react";
import Cookies from "js-cookie";
import AddTaskForm from "./addTaskModal";
import EditTask from "./editTaskModal";
import { useRouter } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3002";

interface Task {
  _id: string;
  title: string;
  description: string;
  status: string;
  startDate?: string;
  endDate?: string;
  createdBy?: string;
  assignedTo?: string[];
}

interface TaskComment {
  Username?: string;
  Comment: string;
  UpdatedAt?: string;
}

interface ApiComment {
  commentId: string;
  userId: string;
  username: string;
  taskId: string;
  taskTitle: string;
  comment: string;
  replied: boolean;
  createdAt?: string;
}

interface CommentDetail {
  userId: string;
  username: string;
  taskId: string;
  taskTitle: string;
  comment: string;
  createdAt?: string;
  repliedTo?: {
    userId: string;
    username: string;
    comment: string;
  };
}

interface UserItem {
  _id: string;
  username: string;
  email: string;
  role: string;
}

interface TaskDetail {
  Title: string;
  Description: string;
  Status: string;
  StartDate: string;
  EndDate: string;
  CreatedBy: string;
  AssignedTo: string[];
  Comment: TaskComment[];
}

export default function ManagerDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskDetails, setTaskDetails] = useState<TaskDetail | null>(null);
  const [isManager, setIsManager] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const token = Cookies.get("auth_token");
  const [editTaskModal, setEditTaskModal] = useState(false);
  const [addTaskModal, setAddTaskModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState<string | null>(null);
  const [commentInput, setCommentInput] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [userEmailInput, setUserEmailInput] = useState("");
  const [assigneeSubmitting, setAssigneeSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [taskComments, setTaskComments] = useState<ApiComment[]>([]);
  const [commentLoading, setCommentLoading] = useState(false);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [selectedCommentDetail, setSelectedCommentDetail] = useState<CommentDetail | null>(null);
  const [commentEditingId, setCommentEditingId] = useState<string | null>(null);
  const [commentEditText, setCommentEditText] = useState("");
  const [commentActionLoading, setCommentActionLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchTasks = async () => {
      setLoading(true);
      setFetchError(null);
      try {
        if (!token) {
          setFetchError("Authentication token missing. Please login again.");
          router.push("/login");
          return;
        }

        const response = await fetch(`${API_BASE_URL}/task`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setTasks(Array.isArray(data.Task) ? data.Task : []);
          setIsManager(true);
          return;
        }

        if (response.status === 403) {
          const userTaskResponse = await fetch(`${API_BASE_URL}/task/user`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          });

          if (userTaskResponse.ok) {
            const userTaskData = await userTaskResponse.json();
            setTasks(Array.isArray(userTaskData.Task) ? userTaskData.Task : []);
            setIsManager(false);
            return;
          }
        }

        let message = "Failed to fetch tasks";
        try {
          const errorBody = await response.json();
          if (errorBody?.message) {
            message = errorBody.message;
          }
        } catch {
          // Keep fallback message if response is not JSON
        }

        setFetchError(message);
        setTasks([]);
      } catch (err) {
        console.error(err);
        setFetchError("Unable to reach server. Please verify backend is running on port 3002.");
        setTasks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [token, router]);

  const fetchTaskById = async (taskId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/task/id/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error("Failed to fetch task details");

      const data = await response.json();
      setTaskDetails(data.Task);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchUsers = async () => {
    if (!token || !isManager) return;
    try {
      const response = await fetch(`${API_BASE_URL}/user`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) return;
      const data = await response.json();
      setUsers(Array.isArray(data.Data) ? data.Data : []);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchTaskComments = async (taskId: string) => {
    if (!token) return;
    setCommentLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/comments?Field=taskId&Value=${taskId}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        setTaskComments([]);
        return;
      }

      const data = await response.json();
      setTaskComments(Array.isArray(data.Comment) ? data.Comment : []);
    } catch (error) {
      console.error(error);
      setTaskComments([]);
    } finally {
      setCommentLoading(false);
    }
  };

  const fetchCommentById = async (commentId: string) => {
    if (!token) return;
    try {
      const response = await fetch(`${API_BASE_URL}/comments/${commentId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) return;
      const data = await response.json();
      setSelectedCommentDetail(data.Comments ?? null);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    if (!selectedTaskId) return;
    fetchTaskById(selectedTaskId);
    fetchTaskComments(selectedTaskId);
  }, [selectedTaskId, token]);

  useEffect(() => {
    if (!isManager) return;
    fetchUsers();
  }, [isManager, token]);

  const handleTaskClick = (id: string) => {
    setSelectedTaskId(id);
  };

  const closeSidebar = () => {
    setSelectedTaskId(null);
    setTaskDetails(null);
    setSelectedCommentId(null);
    setSelectedCommentDetail(null);
    setCommentEditingId(null);
  };

  const handleTaskAdded = (newTask: Task) => {
    setTasks((prev) => [...prev, newTask]);
  };
  const handleTaskUpdated = async (updatedTask: Task) => {
    setTasks((prev) =>
      prev.map((task) => (task._id === updatedTask._id ? updatedTask : task))
    );

    if (selectedTaskId === updatedTask._id) {
      try {
        await fetchTaskById(selectedTaskId);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleLogout = async () => {
    Cookies.remove("auth_token");
    localStorage.removeItem("UserName");
    localStorage.removeItem("Email");
    localStorage.removeItem("Role");
    router.push("/login");
  };
  const handleDeleteTask = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/task/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete task");
      }
      setTasks((prevTask) => prevTask.filter((task) => task._id !== id));
      console.log("Task deleted successfully");
    } catch (error) {
        console.error(error);
    }
  };

  const handleAddUserToTask = async () => {
    if (!selectedTaskId || !token || !userEmailInput.trim()) return;
    setAssigneeSubmitting(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/task/addUser/${selectedTaskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email: userEmailInput.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to add user");
      }

      setUserEmailInput("");
      setActionMessage("User added to task");
      await fetchTaskById(selectedTaskId);
      await refreshTasksByRole();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Add user failed";
      setActionMessage(message);
    } finally {
      setAssigneeSubmitting(false);
    }
  };

  const handleRemoveUserFromTask = async (email: string) => {
    if (!selectedTaskId || !token) return;
    setAssigneeSubmitting(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/task/removeUser/${selectedTaskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to remove user");
      }

      setActionMessage("User removed from task");
      await fetchTaskById(selectedTaskId);
      await refreshTasksByRole();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Remove user failed";
      setActionMessage(message);
    } finally {
      setAssigneeSubmitting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedTaskId || !token) return;
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/task/export-csv/${selectedTaskId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "CSV export failed");
      }
      setActionMessage(data?.message ?? "CSV exported successfully");
    } catch (error) {
      const message = error instanceof Error ? error.message : "CSV export failed";
      setActionMessage(message);
    }
  };

  const handleUploadImages = async () => {
    if (!selectedTaskId || !token || selectedFiles.length === 0) return;
    setUploadingImages(true);
    setActionMessage(null);
    try {
      const formData = new FormData();
      formData.append("taskId", selectedTaskId);
      selectedFiles.forEach((file) => formData.append("files", file));

      const response = await fetch(`${API_BASE_URL}/task/images`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Image upload failed");
      }

      setSelectedFiles([]);
      setActionMessage(data?.message ?? "Images uploaded successfully");
      await fetchTaskById(selectedTaskId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Image upload failed";
      setActionMessage(message);
    } finally {
      setUploadingImages(false);
    }
  };

  const completedTasks = tasks.filter((t) => t.status === "completed");
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress");
  const toDoTasks = tasks.filter((t) => t.status === "to-do");

  const refreshTasksByRole = async () => {
    if (!token) return;
    try {
      const endpoint = isManager ? "/task" : "/task/user";
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) return;
      const data = await response.json();
      setTasks(Array.isArray(data.Task) ? data.Task : []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleUpdateOwnTaskStatus = async (status: "in_progress" | "completed") => {
    if (!selectedTaskId || !token) return;

    setStatusSubmitting(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/task/update/${selectedTaskId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to update task status");
      }

      setActionMessage("Task status updated successfully");
      await refreshTasksByRole();
      await fetchTaskById(selectedTaskId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Status update failed";
      setActionMessage(message);
    } finally {
      setStatusSubmitting(false);
    }
  };

  const handleAddComment = async () => {
    if (!selectedTaskId || !token || !commentInput.trim()) return;

    setCommentSubmitting(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          comment: commentInput.trim(),
          taskId: selectedTaskId,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to add comment");
      }

      setCommentInput("");
      setActionMessage("Comment added successfully");
      await fetchTaskById(selectedTaskId);
      await fetchTaskComments(selectedTaskId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Comment add failed";
      setActionMessage(message);
    } finally {
      setCommentSubmitting(false);
    }
  };

  const handleOpenComment = async (commentId: string) => {
    setSelectedCommentId(commentId);
    setSelectedCommentDetail(null);
    await fetchCommentById(commentId);
  };

  const handleStartEditComment = (commentId: string, currentComment: string) => {
    setCommentEditingId(commentId);
    setCommentEditText(currentComment);
  };

  const handleUpdateComment = async (commentId: string) => {
    if (!token || !commentEditText.trim() || !selectedTaskId) return;

    setCommentActionLoading(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/comments/${commentId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ comment: commentEditText.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to update comment");
      }

      setCommentEditingId(null);
      setCommentEditText("");
      setActionMessage("Comment updated successfully");
      await fetchTaskComments(selectedTaskId);
      if (selectedCommentId === commentId) {
        await fetchCommentById(commentId);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Comment update failed";
      setActionMessage(message);
    } finally {
      setCommentActionLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!token || !selectedTaskId) return;

    setCommentActionLoading(true);
    setActionMessage(null);
    try {
      const response = await fetch(`${API_BASE_URL}/comments/${commentId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message ?? "Failed to delete comment");
      }

      setActionMessage("Comment deleted successfully");
      if (selectedCommentId === commentId) {
        setSelectedCommentId(null);
        setSelectedCommentDetail(null);
      }
      await fetchTaskComments(selectedTaskId);
      await fetchTaskById(selectedTaskId);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Comment delete failed";
      setActionMessage(message);
    } finally {
      setCommentActionLoading(false);
    }
  };

  useEffect(() => {
    const storedUsername =
      localStorage.getItem("UserName") ||
      localStorage.getItem("username") ||
      localStorage.getItem("userName");
    const storedEmail = localStorage.getItem("Email") || "";

    if (storedUsername && storedUsername.trim()) {
      setUsername(storedUsername);
      return;
    }

    if (storedEmail.includes("@")) {
      setUsername(storedEmail.split("@")[0]);
      return;
    }

    setUsername("User");
  }, []);
  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-white bg-opacity-80 z-50">
        <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* Greeting */}
      <div className=" flex items-center justify-center text-xl md:text-2xl lg:text-3xl font-semibold text-gray-700 mb-4">
        Hey! <span className="text-amber-500 text-center"> {username}</span> 👋
      </div>

      {/* Dashboard title */}
      <h1 className="text-3xl font-bold mb-6 text-gray-800 ">Dashboard</h1>

      {/* Add Task Button */}
      {isManager && (
        <div className="flex justify-end mr-16">
          <button
            className="bg-amber-500 hover:bg-amber-600 text-white font-semibold px-6 py-3 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 ease-in-out"
            onClick={() => setAddTaskModal(true)}
          >
            Add Task
          </button>
        </div>
      )}

      {fetchError && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          {fetchError}
        </div>
      )}

      {/* to-do Tasks */}
      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">To-Do</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {toDoTasks.map((task) => (
            <div
              onClick={() => {
                handleTaskClick(task._id);
              }}
              key={task._id}
              className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition border-l-4 border-red-800"
            >
              <h3 className="text-lg font-semibold">{task.title}</h3>
              <p className="text-sm text-gray-500">{task.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* In Progress Tasks */}
      <section className="mb-8">
        <h2 className="text-2xl font-semibold mb-4">In Progress</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {inProgressTasks.map((task) => (
            <div
              onClick={() => {
                handleTaskClick(task._id);
              }}
              key={task._id}
              className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition border-l-4 border-yellow-400"
            >
              <h3 className="text-lg font-semibold">{task.title}</h3>
              <p className="text-sm text-gray-500">In Progress</p>
            </div>
          ))}
        </div>
      </section>

      {/* Completed Tasks */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Completed</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {completedTasks.map((task) => (
            <div
              onClick={() => {
                handleTaskClick(task._id);
              }}
              key={task._id}
              className="bg-white p-4 rounded-lg shadow hover:shadow-lg transition border-l-4 border-green-400"
            >
              <h3 className="text-lg font-semibold">{task.title}</h3>
              <p className="text-sm text-gray-500">Completed</p>
            </div>
          ))}
        </div>
      </section>

      {selectedTaskId && taskDetails && (
        <div className="fixed top-0 right-0 h-full w-96 bg-white shadow-2xl transition-transform transform translate-x-0 z-50 flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-800">
              Task Details
            </h2>
            <button
              onClick={closeSidebar}
              className="text-gray-400 hover:text-gray-600 text-xl font-bold"
            >
              ✕
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {/* Title & Status */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {taskDetails.Title}
              </h1>
              <span
                className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-medium ${
                  taskDetails.Status === "completed"
                    ? "bg-green-100 text-green-800"
                    : taskDetails.Status === "in_progress"
                    ? "bg-yellow-100 text-yellow-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {taskDetails.Status}
              </span>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-1">
                Description
              </h3>
              <p className="text-gray-700">{taskDetails.Description}</p>
            </div>

            {/* Assigned To */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-1">
                Assigned To
              </h3>

              <div className="space-y-2">
                {taskDetails.AssignedTo?.length ? (
                  taskDetails.AssignedTo.map((email) => (
                    <div
                      key={email}
                      className="flex items-center justify-between rounded-md border border-gray-200 bg-gray-50 px-3 py-2"
                    >
                      <span className="text-sm text-gray-700">{email}</span>
                      {isManager && (
                        <button
                          type="button"
                          onClick={() => handleRemoveUserFromTask(email)}
                          disabled={assigneeSubmitting}
                          className="text-xs px-2 py-1 rounded bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-60"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-700 text-sm">No user assigned</p>
                )}
              </div>

              {isManager && (
                <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 p-3">
                  <h4 className="text-xs font-semibold text-amber-800 mb-2">
                    Assign User To Task
                  </h4>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={userEmailInput}
                      onChange={(e) => setUserEmailInput(e.target.value)}
                      list="user-email-options"
                      placeholder="Enter user email"
                      className="flex-1 border border-amber-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                    />
                    <datalist id="user-email-options">
                      {users.map((userItem) => (
                        <option key={userItem._id} value={userItem.email}>
                          {userItem.username}
                        </option>
                      ))}
                    </datalist>
                    <button
                      type="button"
                      onClick={handleAddUserToTask}
                      disabled={assigneeSubmitting || !userEmailInput.trim()}
                      className="bg-amber-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-amber-600 disabled:opacity-60"
                    >
                      {assigneeSubmitting ? "Saving..." : "Add"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Created By */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-1">
                Created By
              </h3>
              <p className="text-gray-700">{taskDetails.CreatedBy}</p>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-600 mb-1">
                  Start Date
                </h3>
                <p className="text-gray-700">
                  {new Date(taskDetails.StartDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-600 mb-1">
                  End Date
                </h3>
                <p className="text-gray-700">
                  {new Date(taskDetails.EndDate).toLocaleDateString()}
                </p>
              </div>
            </div>
            {/* Comments */}
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-gray-600 mb-1">
                Comments
              </h3>

              <div className="space-y-2 max-h-44 overflow-y-auto rounded border border-gray-200 bg-gray-50 p-3">
                {commentLoading ? (
                  <p className="text-gray-600 text-sm">Loading comments...</p>
                ) : taskComments.length > 0 ? (
                  taskComments.map((commentItem) => (
                    <div key={commentItem.commentId} className="rounded bg-white p-2 border border-gray-100">
                      <button
                        type="button"
                        onClick={() => handleOpenComment(commentItem.commentId)}
                        className="text-left w-full"
                      >
                        <p className="text-sm text-gray-800">{commentItem.comment}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          By {commentItem.username}
                          {commentItem.createdAt
                            ? ` • ${new Date(commentItem.createdAt).toLocaleString()}`
                            : ""}
                        </p>
                      </button>

                      {commentEditingId === commentItem.commentId ? (
                        <div className="mt-2 space-y-2">
                          <textarea
                            rows={2}
                            value={commentEditText}
                            onChange={(e) => setCommentEditText(e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-2 py-1 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateComment(commentItem.commentId)}
                              disabled={commentActionLoading || !commentEditText.trim()}
                              className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCommentEditingId(null);
                                setCommentEditText("");
                              }}
                              className="text-xs px-2 py-1 rounded bg-gray-200 text-gray-700 hover:bg-gray-300"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              handleStartEditComment(commentItem.commentId, commentItem.comment)
                            }
                            className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(commentItem.commentId)}
                            disabled={commentActionLoading}
                            className="text-xs px-2 py-1 rounded bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-60"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-600 text-sm">No comments yet</p>
                )}
              </div>

              {selectedCommentId && selectedCommentDetail && (
                <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50 p-3">
                  <p className="text-xs font-semibold text-indigo-800">Comment Details</p>
                  <p className="text-sm text-indigo-900 mt-1">{selectedCommentDetail.comment}</p>
                  <p className="text-xs text-indigo-700 mt-1">
                    By {selectedCommentDetail.username}
                    {selectedCommentDetail.createdAt
                      ? ` • ${new Date(selectedCommentDetail.createdAt).toLocaleString()}`
                      : ""}
                  </p>
                  {selectedCommentDetail.repliedTo ? (
                    <div className="mt-2 rounded-md border border-indigo-200 bg-white p-2">
                      <p className="text-xs text-indigo-700">Replying to {selectedCommentDetail.repliedTo.username}</p>
                      <p className="text-xs text-gray-700">{selectedCommentDetail.repliedTo.comment}</p>
                    </div>
                  ) : null}
                </div>
              )}

              <div className="mt-3">
                <textarea
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  rows={3}
                  placeholder="Write a comment..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddComment}
                  disabled={commentSubmitting || !commentInput.trim()}
                  className="mt-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-60"
                >
                  {commentSubmitting ? "Adding..." : "Add Comment"}
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">
                Attach Images
              </h3>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                className="w-full text-sm text-gray-600"
              />
              <button
                type="button"
                onClick={handleUploadImages}
                disabled={uploadingImages || selectedFiles.length === 0}
                className="mt-2 bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-black disabled:opacity-60"
              >
                {uploadingImages ? "Uploading..." : "Upload Images"}
              </button>
            </div>

            {actionMessage ? (
              <div className="text-sm rounded-md bg-blue-50 text-blue-700 px-3 py-2 border border-blue-100">
                {actionMessage}
              </div>
            ) : null}
          </div>

          {/* uploads  */}
          {/* <div>
              <p className="text-gray-700">
                <span className="font-medium">Uploads: </span>
                {taskDetails.uploads}
              </p>
            </div>  */}

          {/* Footer */}
          <div className="p-6 border-t flex justify-between space-x-2">
            {isManager && (
              <>
                <button
                  className="bg-red-600 rounded-md p-2 text-white hover:bg-red-700"
                  onClick={() => handleDeleteTask(selectedTaskId)}
                >
                  Delete Task
                </button>

                <button
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 ml-16"
                  onClick={() => {
                    setEditTaskModal(true);
                  }}
                >
                  Edit
                </button>

                <button
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                  onClick={handleExportCsv}
                >
                  Export CSV
                </button>
              </>
            )}

            {!isManager && (
              <>
                <button
                  className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 disabled:opacity-60"
                  onClick={() => handleUpdateOwnTaskStatus("in_progress")}
                  disabled={statusSubmitting}
                >
                  In Progress
                </button>
                <button
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60"
                  onClick={() => handleUpdateOwnTaskStatus("completed")}
                  disabled={statusSubmitting}
                >
                  Mark Done
                </button>
              </>
            )}

            <button
              className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 text-gray-700"
              onClick={closeSidebar}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {addTaskModal && (
        <div className="fixed inset-0 flex justify-center items-center bg-black/50 z-60">
          <div className="bg-white p-6 rounded-2xl w-[600px] shadow-lg h-[700px] overflow-y-auto">
            <div>
              <div className="flex justify-end">
                <button
                  onClick={() => setAddTaskModal(false)}
                  className=" text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ✕
                </button>
              </div>
              <AddTaskForm
                token={token}
                onTaskAdded={handleTaskAdded}
                onClose={() => setAddTaskModal(false)}
              />
            </div>
          </div>
        </div>
      )}

      {editTaskModal && selectedTaskId && (
        <div className="fixed inset-0 flex justify-center items-center bg-black/50 z-60">
          <div className="bg-white p-6 rounded-2xl w-[600px] shadow-lg h-[700px] overflow-y-auto">
            <div>
              <div className="flex justify-end">
                <button
                  onClick={() => setEditTaskModal(false)}
                  className=" text-gray-400 hover:text-gray-600 text-xl font-bold"
                >
                  ✕
                </button>
              </div>
              <EditTask
                onTaskUpdate={handleTaskUpdated}
                token={token}
                taskId={selectedTaskId}
                onClose={() => setEditTaskModal(false)}
              />
            </div>
          </div>
        </div>
      )}
      <div className="flex justify-end mr-16">
        <button
          className="bg-red-600 hover:bg-red-800 text-white font-semibold px-6 py-3 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 ease-in-out mt-[300px]"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </div>
  );
}
