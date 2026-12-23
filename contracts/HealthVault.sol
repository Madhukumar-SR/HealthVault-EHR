// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
contract HealthVault {
    address public immutable patient;
    address public immutable doctor;
    address public immutable administrator;
    bool public consent;
    struct Record {bytes32 digest; string cid; address uploader;}
    Record[] private records;
    event RecordUploaded(uint256 indexed id, address indexed actor, bytes32 digest);
    event ConsentChanged(address indexed patient, address indexed doctor, bool permitted);
    event RecordViewed(uint256 indexed id, address indexed actor);
    constructor(address p,address d,address a){require(p!=d && d!=a && p!=a);patient=p;doctor=d;administrator=a;}
    function setConsent(bool allowed) external {require(msg.sender==patient,"Patient only");consent=allowed;emit ConsentChanged(patient,doctor,allowed);}
    function canAccess(address actor) public view returns(bool){return actor==patient || (actor==doctor && consent);}
    function upload(bytes32 digest,string calldata cid) external returns(uint256 id){
        require(canAccess(msg.sender),"Consent required");require(digest!=bytes32(0),"Invalid digest");
        id=records.length;records.push(Record(digest,cid,msg.sender));emit RecordUploaded(id,msg.sender,digest);
    }
    function count() external view returns(uint256){return records.length;}
    // Local demo chain only: on a public chain even private state is observable.
    function anchor(uint256 id) external view returns(bytes32,string memory){require(canAccess(msg.sender),"Consent required");Record memory r=records[id];return(r.digest,r.cid);}
    function logView(uint256 id) external {require(canAccess(msg.sender),"Consent required");require(id<records.length,"Unknown record");emit RecordViewed(id,msg.sender);}
}
