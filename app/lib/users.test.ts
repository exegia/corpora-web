import Project from "@/lib/projects";
import { getSupabase } from "@/lib/supabase";
import User from "@/lib/user";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase", () => ({ getSupabase: vi.fn() }))

function mockQuery(result: {
  data: unknown
  error: { message?: string } | null
}) {
  const order = vi.fn().mockResolvedValue(result)
  const select = vi.fn(() => ({ order }))
  const from = vi.fn(() => ({ select }))
  vi.mocked(getSupabase).mockReturnValue({ from } as never)
  return { from, select, order }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("listUsers", () => {
  it("reads the user_directory table ordered by name", async () => {
    const rows = [
      { id: "u1", name: "Ada Researcher", username: "ada" },
      { id: "u2", name: null, username: "ben" },
    ]
    const { from, select, order } = mockQuery({ data: rows, error: null })

    await expect(User.listUsers()).resolves.toEqual(rows)
    expect(from).toHaveBeenCalledWith("user_directory")
    // Exact on purpose: one column the database does not grant fails the whole request.
    expect(select).toHaveBeenCalledWith("id, name, username")
    expect(order).toHaveBeenCalledWith("name", { ascending: true })
  })

  it("returns an empty list when the directory has no rows", async () => {
    mockQuery({ data: null, error: null })
    await expect(User.listUsers()).resolves.toEqual([])
  })

  it("surfaces failures as DataError, never silently", async () => {
    mockQuery({ data: null, error: { message: "boom" } })
    await expect(User.listUsers()).rejects.toMatchObject({
      name: "DataError",
      code: "unknown",
    })
    await expect(User.listUsers()).rejects.toBeInstanceOf(Project.Errors.DataError)
  })
})

describe("isCurrentSuperadmin", () => {
    it.each([true, false])("returns the trusted role %s", async role => {
        const rpc = vi.fn().mockResolvedValue({ data: role, error: null })
        vi.mocked(getSupabase).mockReturnValue({ rpc } as never)
        await expect(User.isCurrentSuperadmin()).resolves.toBe(role)
        expect(rpc).toHaveBeenCalledWith("corpora_project_superadmin")
    })

    it("fails closed for signed-out, invalid and unavailable sessions", async () => {
        const rpc = vi
            .fn()
            .mockResolvedValueOnce({ data: null, error: { message: "not signed in" } })
            .mockResolvedValueOnce({ data: "true", error: null })
            .mockRejectedValueOnce(new Error("offline"))
        vi.mocked(getSupabase).mockReturnValue({ rpc } as never)
        await expect(User.isCurrentSuperadmin()).resolves.toBe(false)
        await expect(User.isCurrentSuperadmin()).resolves.toBe(false)
        await expect(User.isCurrentSuperadmin()).resolves.toBe(false)
    })
})
