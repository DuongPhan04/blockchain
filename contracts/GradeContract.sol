// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract GradeContract {
    struct Grade {
        string subject;
        uint8 score;
        uint256 timestamp;
        bool isAppeal;           // true = điểm sau phúc khảo
        uint256 originalIndex;   // index của điểm gốc (nếu là phúc khảo)
        string appealReason;     // lý do phúc khảo
    }

    mapping(string => Grade[]) public studentGrades;
    // Track all student IDs that have at least one grade
    string[] private studentIds;
    mapping(string => bool) private studentExists;
    address public owner;

    event GradeAdded(string studentId, string subject, uint8 score, bool isAppeal);
    event AppealSubmitted(string studentId, string subject, uint8 newScore, string reason);

    constructor() {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function.");
        _;
    }

    function addGrade(string memory studentId, string memory subject, uint8 score) public onlyOwner {
        require(score <= 100, "Score must be between 0 and 100.");
        // If this is the first time we see this student, record the id
        if (!studentExists[studentId]) {
            studentExists[studentId] = true;
            studentIds.push(studentId);
        }
        studentGrades[studentId].push(Grade(subject, score, block.timestamp, false, 0, ""));
        emit GradeAdded(studentId, subject, score, false);
    }

    // Hàm thêm điểm phúc khảo
    function addAppealGrade(
        string memory studentId, 
        string memory subject, 
        uint8 newScore,
        uint256 originalIndex,
        string memory reason
    ) public onlyOwner {
        require(newScore <= 100, "Score must be between 0 and 100.");
        require(studentExists[studentId], "Student does not exist.");
        require(originalIndex < studentGrades[studentId].length, "Invalid original grade index.");
        
        // Kiểm tra môn học có khớp không
        require(
            keccak256(bytes(studentGrades[studentId][originalIndex].subject)) == keccak256(bytes(subject)),
            "Subject does not match original grade."
        );
        
        studentGrades[studentId].push(Grade(subject, newScore, block.timestamp, true, originalIndex, reason));
        emit AppealSubmitted(studentId, subject, newScore, reason);
        emit GradeAdded(studentId, subject, newScore, true);
    }

    function getGrades(string memory studentId) public view returns (Grade[] memory) {
        return studentGrades[studentId];
    }

    function getAllStudentIds() public view returns (string[] memory) {
        return studentIds;
    }
}
