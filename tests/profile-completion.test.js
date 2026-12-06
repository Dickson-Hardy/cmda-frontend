import test from "node:test";
import assert from "node:assert/strict";
import { missingProfileFields } from "../src/utilities/profileCompletion.js";

test("optional fields (photo, phone, bio, DOB, middle name, socials) never trigger profile completion", () => {
  const doctor = {
    _id: "u1",
    role: "Doctor",
    firstName: "Ada",
    lastName: "Okafor",
    gender: "Female",
    region: "Lagos",
    licenseNumber: "MDCN-12345",
    specialty: "Internal Medicine",
    yearsOfExperience: "5 Years and Above",
    avatarUrl: "",
    phone: "",
    bio: "",
    dateOfBirth: null,
    middleName: "",
    leadershipPosition: "",
  };
  assert.deepEqual(missingProfileFields(doctor), []);

  const student = {
    _id: "u2",
    role: "Student",
    firstName: "Tunde",
    lastName: "Bello",
    gender: "Male",
    region: "UNILAG",
    admissionYear: "2022",
    yearOfStudy: "400L",
  };
  assert.deepEqual(missingProfileFields(student), []);
});

test("only genuinely missing required role fields are reported", () => {
  const incompleteDoctor = {
    _id: "u3",
    role: "Doctor",
    firstName: "Ada",
    lastName: "Okafor",
    gender: "Female",
    region: "",
    licenseNumber: "MDCN-12345",
    specialty: "",
    yearsOfExperience: "0 - 5 Years",
  };
  assert.deepEqual(missingProfileFields(incompleteDoctor), ["chapter/region", "specialty"]);
});
